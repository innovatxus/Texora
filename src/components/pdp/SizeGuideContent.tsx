import { HOW_TO_MEASURE, type SizeGuide } from "@/config/size-guides";
import { T, Tx } from "@/i18n/client";

/** Self-drawn measuring figure: chest, waist, hip and inseam guides. */
function MeasureFigure() {
  return (
    <svg
      viewBox="0 0 160 300"
      className="h-56 w-auto text-ink-soft"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <circle cx="80" cy="30" r="16" />
      <path d="M80 46v14M50 70q30-14 60 0l8 70-14 4-6-44v60l8 120h-22l-14-100-14 100H40l8-120V100l-6 44-14-4z" />
      <g strokeDasharray="4 4" className="text-accent" stroke="currentColor">
        <path d="M44 92h72" />
        <path d="M50 128h60" />
        <path d="M46 160h68" />
        <path d="M86 176v100" />
      </g>
    </svg>
  );
}

/** Measurements table with notes. */
export function SizeGuideTable({ guide }: { guide: SizeGuide }) {
  return (
    <>
      <div
        tabIndex={0}
        role="region"
        aria-label={guide.title}
        className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-ink"
      >
        <table className="w-full text-sm tabular-nums">
          <caption className="sr-only">
            <Tx>{guide.title}</Tx>
            <T>{", measurements in inches"}</T>
          </caption>
          <thead>
            <tr className="border-b border-line-strong text-start">
              <th scope="col" className="py-2 pe-4 font-medium">
                <T>{"Size"}</T>
              </th>
              {guide.columns.map((c) => (
                <th key={c} scope="col" className="py-2 pe-4 font-medium">
                  <Tx>{c}</Tx> <T>{"(in)"}</T>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {guide.rows.map((row) => (
              <tr key={row.size} className="border-b border-line">
                <th scope="row" className="py-2 pe-4 text-start font-medium">
                  {row.size}
                </th>
                {row.values.map((value, i) => (
                  <td key={guide.columns[i] ?? i} className="py-2 pe-4 text-ink-soft">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-4 list-disc ps-5 text-sm text-ink-soft">
        {guide.notes.map((n) => (
          <li key={n}>
            <Tx>{n}</Tx>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Figure plus how-to-measure definitions. */
export function HowToMeasure({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <>
      <Heading className="mt-8 text-label">
        <T>{"How to measure"}</T>
      </Heading>
      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <MeasureFigure />
        <dl className="grid gap-3 text-sm">
          {HOW_TO_MEASURE.map((m) => (
            <div key={m.label}>
              <dt className="font-medium">
                <Tx>{m.label}</Tx>
              </dt>
              <dd className="text-ink-soft">
                <Tx>{m.text}</Tx>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
