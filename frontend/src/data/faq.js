// Perguntas frequentes. As 7 primeiras vêm da página inicial da versão 2026.1
// (atualizadas para médicos, dentistas e Fator R); as demais foram incluídas na 2026.2.
export const FAQS_PRINCIPAIS = [
  {
    pergunta: "Para quem é esta calculadora?",
    resposta: "Foi desenvolvida especialmente para Psicólogos, Arquitetos, Advogados, Médicos e Dentistas que desejam descobrir de forma rápida se é mais barato atuar como Pessoa Física ou abrir um CNPJ (Pessoa Jurídica).",
  },
  {
    pergunta: "Quais tributos são considerados no comparativo?",
    resposta: "Para Pessoa Física, utilizamos a Tabela Progressiva do IRPF abatendo as despesas do Livro Caixa (ou o desconto simplificado de R$ 607,20, se for maior), com a redução de 2026 (Lei 15.270/2025). Para Pessoa Jurídica, aplicamos as alíquotas do Simples Nacional (Anexos III, IV ou V, dependendo da profissão e do Fator R) e o INSS obrigatório sobre o Pró-labore.",
  },
  {
    pergunta: "Vale a pena abrir CNPJ ganhando pouco?",
    resposta: "Depende do seu caso. O nosso comparativo mostra, no gráfico de ponto de equilíbrio, a partir de qual renda os impostos da Pessoa Física passam a ficar mais caros que os do Simples Nacional.",
  },
  {
    pergunta: "O que é o Fator R que o sistema menciona?",
    resposta: "O Fator R é uma regra do Simples Nacional que afeta Médicos, Dentistas, Psicólogos e Arquitetos. É a divisão da folha de pagamento (incluindo o pró-labore) pela receita bruta dos últimos 12 meses. Se ficar igual ou acima de 28%, a tributação é pelo Anexo III (a partir de 6%); abaixo de 28%, pelo Anexo V (a partir de 15,5%). A ferramenta faz esse cálculo automaticamente e mostra o anexo aplicado.",
  },
  {
    pergunta: "A calculadora substitui um contador?",
    resposta: "Não. A calculadora é uma ferramenta de simulação e tomada de decisão tributária. Após descobrir o regime mais vantajoso, é fundamental contratar um contador habilitado para realizar a abertura da empresa e gerir as obrigações fiscais.",
  },
  {
    pergunta: "Qual é o ano-base dos cálculos da ferramenta?",
    resposta: "Todos os cálculos, limites de isenção e o salário mínimo vigente (R$ 1.621,00) estão projetados e atualizados para o ano-calendário de 2026.",
  },
  {
    pergunta: "O sistema armazena meus dados financeiros?",
    resposta: "As simulações são processadas no seu navegador e ficam no histórico apenas enquanto a aba estiver aberta. Só são gravadas no nosso banco de dados se você entrar com a sua conta.",
  },
];

export const FAQS_EXTRAS = [
  {
    pergunta: "Preciso criar uma conta para usar a calculadora?",
    resposta: "Não. A calculadora funciona sem login. Com uma conta, as suas simulações ficam salvas e aparecem no Histórico sempre que você entrar.",
  },
  {
    pergunta: "Como informo a folha de pagamento para o Fator R?",
    resposta: "Quando você escolhe Médico, Dentista, Psicólogo ou Arquiteto, aparece o campo de despesa mensal com pró-labore e folha de pagamento. Informe quanto paga por mês de pró-labore e salários. Exemplo: renda de R$ 10.000 e folha de R$ 2.800 dão Fator R de 28% e Anexo III.",
  },
  {
    pergunta: "Qual é a diferença entre alíquota nominal e alíquota efetiva?",
    resposta: "A nominal é a da faixa da tabela do Simples Nacional. A efetiva desconta a parcela a deduzir: (receita de 12 meses × alíquota nominal − parcela a deduzir) ÷ receita de 12 meses. Com renda de até R$ 15.000 por mês (R$ 180 mil por ano, 1ª faixa), as duas são iguais; acima disso, a efetiva fica menor que a nominal.",
  },
  {
    pergunta: "Os custos mensais reduzem o imposto da PJ?",
    resposta: "Não. No Simples Nacional o imposto incide sobre o faturamento. Os custos reduzem apenas a base do IRPF da Pessoa Física (Livro Caixa).",
  },
  {
    pergunta: "O que vem no relatório em PDF?",
    resposta: "Cabeçalho do NAF/Unichristus com data e hora de emissão, aviso de que os valores são estimativas, o regime mais vantajoso, o gráfico comparativo e a memória de cálculo com a base e a alíquota de cada tributo.",
  },
  {
    pergunta: "Posso exportar o meu histórico?",
    resposta: "Sim. Na página Histórico, use o botão Exportar CSV. O arquivo abre no Excel com todas as simulações da sessão.",
  },
  {
    pergunta: "Quais CNAEs são referência para essas profissões?",
    resposta: "Psicólogo 8650-0/03; Arquiteto 7111-1/00; Advogado 6911-7/01; Médico 8630-5/01, 8630-5/02 ou 8630-5/03; Dentista 8630-5/04. Confirme a classificação correta com um contador.",
  },
];
