import { ixcService } from "../src/services/ixcService";

async function runTests() {
  console.log("🚀 Iniciando testes com dados reais...");
  const cnpj = "10484076000274";

  try {
    console.log(`\n🔍 1. Testando busca de cliente: ${cnpj}`);
    const clientes = await ixcService.buscarClientesPorCpf(cnpj);
    console.log(`✅ Clientes encontrados: ${clientes.length}`);

    if (clientes.length === 0) {
        console.log("❌ Nenhum cliente encontrado.");
        return;
    }

    const clienteId = clientes[0].id;
    console.log(`   ID do Cliente: ${clienteId}`);

    console.log(`\n🔍 2. Testando listagem financeira (Faturas) para cliente ${clienteId}`);
    const faturas = await ixcService.financeiroListar(Number(clienteId));
    console.log(`✅ Faturas encontradas: ${faturas.length}`);

    console.log(`\n🔍 3. Testando listagem de Notas Fiscais para cliente ${clienteId}`);
    const notas = await ixcService.listarNotasFiscais(Number(clienteId));
    console.log(`✅ Notas fiscais encontradas: ${notas.length}`);

    console.log("\n✨ Todos os testes de LEITURA foram concluídos com sucesso.");
  } catch (error) {
    console.error("\n❌ Erro durante os testes:", error);
  }
}

runTests();
