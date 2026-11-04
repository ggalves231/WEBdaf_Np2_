import { useMemo } from "react";
import { moeda, projetarPontoEquilibrio } from "../utils/calculoTributario";

// Dimensões internas do SVG (o desenho escala com a largura da tela via viewBox).
const L = 640;
const A = 300;
const M = { topo: 16, dir: 16, base: 40, esq: 64 };

/**
 * Gráfico de ponto de equilíbrio (funcionalidade opcional 2.5):
 * mostra, para rendas de até R$ 15.000 (ou até o dobro da renda informada), o custo mensal na PF e na PJ,
 * mantendo as mesmas proporções de custos e folha informadas pelo usuário,
 * e destaca a faixa de renda em que a PJ passa a ser vantajosa.
 */
export default function GraficoPontoEquilibrio({ entrada }) {
  const { pontos, faixasPJ } = useMemo(() => projetarPontoEquilibrio(entrada), [entrada]);

  const maxX = pontos[pontos.length - 1].renda;
  const maxY = Math.max(...pontos.map((p) => Math.max(p.pf, p.pj)), 1) * 1.08;
  const x = (v) => M.esq + (v / maxX) * (L - M.esq - M.dir);
  const y = (v) => A - M.base - (v / maxY) * (A - M.topo - M.base);

  const linha = (chave) => pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.renda).toFixed(1)},${y(p[chave]).toFixed(1)}`).join(" ");

  const marcasX = Array.from({ length: 6 }, (_, i) => (maxX / 5) * i);
  const marcasY = Array.from({ length: 5 }, (_, i) => (maxY / 4) * i);

  const resumo =
    faixasPJ.length === 0
      ? `Com as proporções informadas, a Pessoa Física fica mais barata em toda a faixa de até ${moeda(maxX)}.`
      : faixasPJ
          .map((f) =>
            f.ate >= maxX
              ? `a Pessoa Jurídica passa a ser vantajosa a partir de cerca de ${moeda(f.de)} de renda mensal`
              : `a Pessoa Jurídica é vantajosa entre cerca de ${moeda(f.de)} e ${moeda(f.ate)}`,
          )
          .join("; e ")
          .replace(/^./, (c) => c.toUpperCase()) + ".";

  return (
    <figure className="m-0">
      <p className="mb-3 text-sm text-[#132436]">
        <strong>{resumo}</strong>
      </p>

      <svg
        viewBox={`0 0 ${L} ${A}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Gráfico de linhas do custo mensal estimado na PF e na PJ conforme a renda. ${resumo}`}
      >
        {/* Faixas em que a PJ é mais vantajosa */}
        {faixasPJ.map((f) => (
          <rect
            key={f.de}
            x={x(f.de)}
            y={M.topo}
            width={Math.max(2, x(f.ate) - x(f.de))}
            height={A - M.topo - M.base}
            fill="var(--grafico-faixa, #16a34a)"
            opacity="0.12"
          />
        ))}

        {/* Grade e eixo Y */}
        {marcasY.map((v) => (
          <g key={v}>
            <line x1={M.esq} x2={L - M.dir} y1={y(v)} y2={y(v)} stroke="var(--grafico-grade, #e5e7eb)" strokeWidth="1" />
            <text x={M.esq - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--grafico-eixo, #4b5563)">
              {Math.round(v).toLocaleString("pt-BR")}
            </text>
          </g>
        ))}

        {/* Eixo X */}
        {marcasX.map((v) => (
          <text key={v} x={x(v)} y={A - M.base + 18} textAnchor={v === maxX ? "end" : "middle"} fontSize="12" fill="var(--grafico-eixo, #4b5563)">
            {v === 0 ? "0" : `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`}
          </text>
        ))}
        <text x={(L + M.esq) / 2} y={A - 4} textAnchor="middle" fontSize="12" fill="var(--grafico-eixo, #4b5563)">
          Renda mensal (R$)
        </text>

        {/* Renda informada na simulação */}
        <line
          x1={x(entrada.renda)}
          x2={x(entrada.renda)}
          y1={M.topo}
          y2={A - M.base}
          stroke="var(--grafico-texto, #132436)"
          strokeDasharray="2 4"
          strokeWidth="1.5"
        />
        <text x={x(entrada.renda) + 4} y={M.topo + 12} fontSize="12" fill="var(--grafico-texto, #132436)">
          sua renda
        </text>

        <path d={linha("pf")} fill="none" stroke="var(--grafico-pf, #2563eb)" strokeWidth="3" />
        <path d={linha("pj")} fill="none" stroke="var(--grafico-pj, #CD371F)" strokeWidth="3" strokeDasharray="8 5" />
      </svg>

      <figcaption className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#4b5563]">
        <span className="flex items-center gap-2">
          <svg width="28" height="8" aria-hidden="true">
            <line x1="0" x2="28" y1="4" y2="4" stroke="var(--grafico-pf, #2563eb)" strokeWidth="3" />
          </svg>
          Pessoa Física (linha contínua)
        </span>
        <span className="flex items-center gap-2">
          <svg width="28" height="8" aria-hidden="true">
            <line x1="0" x2="28" y1="4" y2="4" stroke="var(--grafico-pj, #CD371F)" strokeWidth="3" strokeDasharray="8 5" />
          </svg>
          Pessoa Jurídica (linha tracejada)
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-5 rounded-sm" style={{ background: "var(--grafico-faixa, #16a34a)", opacity: 0.25 }} aria-hidden="true" />
          Faixa em que a PJ é vantajosa
        </span>
      </figcaption>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-[#B32E19]">Ver os valores em tabela</summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-gray-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-gray-50">
              <tr>
                <th scope="col" className="px-2 py-1">Renda</th>
                <th scope="col" className="px-2 py-1">PF</th>
                <th scope="col" className="px-2 py-1">PJ</th>
              </tr>
            </thead>
            <tbody>
              {pontos
                .filter((_, i) => (i + 1) % 6 === 0)
                .map((p) => (
                  <tr key={p.renda} className="border-t border-gray-200">
                    <th scope="row" className="px-2 py-1 font-medium">{moeda(p.renda)}</th>
                    <td className="px-2 py-1">{moeda(p.pf)}</td>
                    <td className="px-2 py-1">{moeda(p.pj)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
