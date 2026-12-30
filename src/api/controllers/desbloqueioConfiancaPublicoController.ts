import { Request, Response } from "express";
import { ixcService } from "../../services/ixcService";

const normalizeDocument = (value: unknown) => String(value || "").replace(/\D/g, "");

function isValidDocument(value: string): boolean {
  if (value.length === 11) {
    if (/^(\d)\1{10}$/.test(value)) return false;
    const digits = value.split("").map(Number);
    const first = digits.slice(0, 9).reduce((sum, digit, index) => sum + digit * (10 - index), 0);
    const d1 = (first * 10) % 11 % 10;
    const second = digits.slice(0, 9).concat(d1).reduce((sum, digit, index) => sum + digit * (11 - index), 0);
    const d2 = (second * 10) % 11 % 10;
    return d1 === digits[9] && d2 === digits[10];
  }
  if (value.length === 14) {
    if (/^(\d)\1{13}$/.test(value)) return false;
    const calc = (base: number[], weights: number[]) => {
      const remainder = base.reduce((sum, digit, index) => sum + digit * weights[index], 0) % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    };
    const digits = value.split("").map(Number);
    const d1 = calc(digits.slice(0, 12), [5,4,3,2,9,8,7,6,5,4,3,2]);
    const d2 = calc(digits.slice(0, 12).concat(d1), [6,5,4,3,2,9,8,7,6,5,4,3,2]);
    return d1 === digits[12] && d2 === digits[13];
  }
  return false;
}

async function resolveOwnedContract(document: string, rawContractId: string) {
  const cpfCnpj = normalizeDocument(document);
  const contractId = Number(rawContractId);
  if (!isValidDocument(cpfCnpj) || !Number.isSafeInteger(contractId) || contractId <= 0) {
    return { error: "Dados inválidos." as const };
  }

  const customers = await ixcService.buscarClientesPorCpf(cpfCnpj);
  const customer = customers.find((item: any) => normalizeDocument(item.cnpj_cpf) === cpfCnpj);
  if (!customer) return { error: "Cadastro não localizado." as const };

  const contract: any = await ixcService.buscarContratoPorId(contractId);
  if (!contract || String(contract.id_cliente) !== String(customer.id)) {
    return { error: "Contrato não localizado para este documento." as const };
  }
  return { customer, contract };
}

function isFinancialBlock(contract: any): boolean {
  // Configure somente após validar o código oficial de bloqueio financeiro no IXC.
  const allowedStatuses = String(process.env.IXC_TRUST_UNLOCK_FINANCIAL_STATUS || "")
    .split(",")
    .map((status) => status.trim().toUpperCase())
    .filter(Boolean);
  return allowedStatuses.includes(String(contract?.status_internet || "").trim().toUpperCase());
}

async function hasOverdueOpenInvoice(customerId: number, contractId: number): Promise<boolean> {
  const invoices: any[] = await ixcService.financeiroListar(customerId, contractId);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return invoices.some((invoice) => {
    if (String(invoice.status || "").toUpperCase() !== "A") return false;
    const due = new Date(String(invoice.data_vencimento || ""));
    if (Number.isNaN(due.getTime())) return false;
    due.setHours(0, 0, 0, 0);
    return due < today;
  });
}

export async function consultarElegibilidadeDesbloqueio(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, private");
  try {
    const result = await resolveOwnedContract(req.body?.cpfCnpj, String(req.params.id || ""));
    if ("error" in result) return res.status(404).json({ success: false, podeDesbloquearConfianca: false, message: result.error });

    const financialBlock = isFinancialBlock(result.contract);
    const overdue = financialBlock
      ? await hasOverdueOpenInvoice(Number(result.customer.id), Number(result.contract.id))
      : false;

    return res.json({
      success: true,
      podeDesbloquearConfianca: financialBlock && overdue,
      motivo: financialBlock && overdue ? "INADIMPLENCIA" : "NAO_ELEGIVEL",
    });
  } catch (error) {
    console.error("[trust-unlock] Falha ao consultar elegibilidade", error instanceof Error ? error.message : "unknown");
    return res.status(502).json({ success: false, podeDesbloquearConfianca: false, message: "Não foi possível consultar seu acesso agora." });
  }
}

export async function solicitarDesbloqueioConfiancaPublico(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, private");
  try {
    const result = await resolveOwnedContract(req.body?.cpfCnpj, String(req.params.id || ""));
    if ("error" in result) return res.status(404).json({ success: false, message: result.error });

    if (!isFinancialBlock(result.contract) ||
        !(await hasOverdueOpenInvoice(Number(result.customer.id), Number(result.contract.id)))) {
      return res.status(403).json({ success: false, message: "Este contrato não está elegível para liberação de confiança." });
    }

    if (!process.env.IXC_TRUST_UNLOCK_FINANCIAL_STATUS) {
      return res.status(503).json({ success: false, message: "A liberação de confiança está temporariamente indisponível. Fale com nosso atendimento." });
    }

    const response = await ixcService.desbloqueioConfianca(Number(result.contract.id));
    const responseText = JSON.stringify(response || {}).toLowerCase();

    if (/já utilizou|ja utilizou|limite.*(m[eê]s|mensal)|uma vez por m[eê]s|desbloqueio.*realizado anteriormente/.test(responseText)) {
      return res.status(409).json({ success: false, code: "MONTHLY_LIMIT", message: "Você já utilizou a liberação de confiança neste mês. Para continuar, entre em contato com nossa equipe." });
    }

    const explicitlyFailed = response?.success === false || response?.type === "error" || response?.status === "error";
    const explicitlySucceeded = response?.success === true || response?.type === "success" || response?.status === "success";
    if (explicitlyFailed || !explicitlySucceeded) {
      console.warn("[trust-unlock] IXC não confirmou o desbloqueio", { contractId: Number(result.contract.id), responseType: typeof response });
      return res.status(502).json({ success: false, message: "Não foi possível liberar seu acesso agora. Tente novamente em alguns instantes ou fale com nosso atendimento." });
    }

    return res.json({
      success: true,
      message: "Acesso liberado com sucesso! Para restabelecer sua conexão, desligue seu modem/roteador da tomada, aguarde 30 segundos e ligue-o novamente. Aguarde alguns instantes até que a conexão seja restabelecida.",
    });
  } catch (error) {
    console.error("[trust-unlock] Falha na solicitação", error instanceof Error ? error.message : "unknown");
    return res.status(502).json({ success: false, message: "Não foi possível liberar seu acesso agora. Tente novamente em alguns instantes ou fale com nosso atendimento." });
  }
}
