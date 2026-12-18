"use client"

import { Bar, BarChart, CartesianGrid, Label, Pie, PieChart, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

type AllocationDatum = { name: string; amount: number; percent?: number }
type PerformanceDatum = { month: string; income: number; expense: number; saving: number }

const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

const performanceConfig = {
  income: { label: "Income", color: "var(--chart-1)" },
  expenses: { label: "Expenses", color: "var(--chart-2)" },
  savings: { label: "Savings", color: "var(--chart-3)" },
} satisfies ChartConfig

const formatAmount = (amount: number) => `UGX ${new Intl.NumberFormat("en-UG").format(Math.round(amount))}`
const compactAmount = (amount: number) => {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}m`
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`
  return String(Math.round(amount))
}

function DonutBreakdown({ data, caption }: { data: AllocationDatum[]; caption: string }) {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.amount), 0)

  if (!data.length || total === 0) {
    return (
      <div className="donut-breakdown">
        <p className="empty-row" style={{ gridColumn: "1 / -1" }}>
          No data to display yet.
        </p>
      </div>
    )
  }

  const config = data.reduce<ChartConfig>((result, item, index) => {
    result[`slice${index}`] = {
      label: item.name,
      color: chartColors[index % chartColors.length],
    }
    return result
  }, {})

  const chartData = data.map((item, index) => ({
    ...item,
    amount: Math.max(0, item.amount),
    fill: `var(--color-slice${index})`,
  }))

  return (
    <div className="donut-breakdown">
      <ChartContainer config={config} className="donut-chart">
        <PieChart accessibilityLayer>
          <Pie
            data={chartData}
            dataKey="amount"
            nameKey="name"
            innerRadius={43}
            outerRadius={66}
            paddingAngle={3}
            strokeWidth={0}
          >
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox)) return null
                return (
                  <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={viewBox.cx} dy="-0.15em" className="donut-center-value">{compactAmount(total)}</tspan>
                    <tspan x={viewBox.cx} dy="1.5em" className="donut-center-caption">{caption}</tspan>
                  </text>
                )
              }}
            />
          </Pie>
          <ChartTooltip
            content={
              <ChartTooltipContent
                nameKey="name"
                hideLabel
                formatter={(value) => formatAmount(Number(value))}
              />
            }
          />
        </PieChart>
      </ChartContainer>
      <ul className="donut-legend">
        {data.map((item, index) => (
          <li key={item.name}>
            <span className="donut-legend-swatch" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
            <span className="donut-legend-copy">
              <span>{item.name}</span>
              <small>{formatAmount(item.amount)}</small>
            </span>
            <strong>{item.percent ?? Math.round((Math.max(0, item.amount) / total) * 100)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AllocationDonut({ data }: { data: AllocationDatum[] }) {
  return <DonutBreakdown data={data} caption="UGX allocated" />
}

export function ExpenseCategoryDonut({
  data = [],
  total,
  totalLabel = "UGX spent",
}: {
  data?: AllocationDatum[]
  total?: number
  totalLabel?: string
}) {
  const realTotal = total ?? data.reduce((sum, item) => sum + item.amount, 0)
  return <DonutBreakdown data={data} caption={totalLabel} />
}

export function PerformanceBarChart({ data }: { data: PerformanceDatum[] }) {
  const chartData = data.map(({ month, income, expense, saving }) => ({
    month,
    income,
    expenses: expense,
    savings: saving,
  }))

  return (
    <ChartContainer config={performanceConfig} className="report-performance-chart">
      <BarChart accessibilityLayer data={chartData} margin={{ left: 2, right: 6 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 4" />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={34}
          tickFormatter={(value: number) => `${value}m`}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value) => `UGX ${Number(value).toFixed(1)}m`}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="income" fill="var(--color-income)" radius={[5, 5, 0, 0]} maxBarSize={20} />
        <Bar dataKey="expenses" fill="var(--color-expenses)" radius={[5, 5, 0, 0]} maxBarSize={20} />
        <Bar dataKey="savings" fill="var(--color-savings)" radius={[5, 5, 0, 0]} maxBarSize={20} />
      </BarChart>
    </ChartContainer>
  )
}