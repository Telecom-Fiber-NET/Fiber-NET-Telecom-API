import { Request, Response, Router } from "express";
import { ixcService } from "../../services/ixcService";

const router = Router();

router.post("/boletos/cpf", async (req: Request, res: Response) => {
  const { cpfCnpj } = req.body;

  if (!cpfCnpj) {
    return res.status(400).json({ error: "CPF/CNPJ é obrigatório" });
  }

  try {
    const clientes = await ixcService.buscarClientesPorCpf(cpfCnpj);
    if (!clientes || clientes.length === 0) {
      return res.status(404).json({ error: "Nenhum cliente encontrado para este documento" });
    }

    let todosBoletos: any[] = [];
    let clientesAgregados = clientes.map(c => ({ id: c.id, nome: c.razao, cpfCnpj: c.cnpj_cpf }));

    for (const cliente of clientes) {
      const faturas = await ixcService.financeiroListar(Number(cliente.id));
      todosBoletos = [...todosBoletos, ...faturas];
    }

    return res.json({
      success: true,
      cpfCnpj,
      boletos: todosBoletos,
      clientes: clientesAgregados
    });
  } catch (error) {
    console.error("Erro ao buscar boletos por CPF:", error);
    return res.status(500).json({ error: "Erro ao processar busca de boletos" });
  }
});

export default router;
