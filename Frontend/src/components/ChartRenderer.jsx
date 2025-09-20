import React from "react";
import {
  BarChart, Bar,
  LineChart, Line,
  PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid,
  ResponsiveContainer,
} from "recharts";

// ✅ Custom Legend Renderer
const renderCustomLegend = (props) => {
  const { payload } = props;
  return (
    <ul className="flex flex-wrap gap-2 justify-center max-w-full overflow-x-auto">
      {payload.map((entry, index) => (
        <li key={`item-${index}`} className="flex items-center gap-1 text-sm">
          <span
            className="inline-block w-3 h-3"
            style={{ backgroundColor: entry.color }}
          />
          <span className="truncate max-w-[100px]">{entry.value}</span>
        </li>
      ))}
    </ul>
  );
};

export default function ChartRenderer({ config, data }) {
  // ✅ Defaults
  const defaultColors = ["#8884d8", "#82ca9d", "#ffc658", "#ff7f50", "#0088FE"];
  const getColor = (tag, i) =>
    config.colors?.[tag] ||
    config.colors?.[i] ||
    config.fill ||
    config.stroke ||
    defaultColors[i % defaultColors.length];

  // ✅ Chart Switch
  switch (config.graphType) {
    case "bar":
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray={config.gridDash || "3 3"} />
              <XAxis dataKey={config.xKey || "name"} />
              <YAxis />
              <Tooltip />
              <Legend content={renderCustomLegend} />
              {config.tags.map((tag, i) => (
                <Bar
                  key={tag}
                  dataKey={tag}
                  fill={getColor(tag, i)}
                  barSize={config.barSize || 30}
                  stackId={config.stackId || undefined}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      );

    case "line":
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray={config.gridDash || "3 3"} />
              <XAxis dataKey={config.xKey || "name"} />
              <YAxis />
              <Tooltip />
              <Legend content={renderCustomLegend} />
              {config.tags.map((tag, i) => (
                <Line
                  key={tag}
                  type={config.lineType || "monotone"}
                  dataKey={tag}
                  stroke={getColor(tag, i)}
                  strokeWidth={config.strokeWidth || 2}
                  dot={config.showDots ?? true}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      );

    case "pie": {
      const latest = data[data.length - 1] || {};
      const pieData = config.tags.map((tag) => ({
        name: tag,
        value: latest[tag] || 0,
      }));
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={config.outerRadius || "80%"}
                innerRadius={config.innerRadius || "40%"}
                label={config.showLabels ?? true}
              >
                {pieData.map((entry, i) => (
                  <Cell key={`cell-${i}`} fill={getColor(entry.name, i)} />
                ))}
              </Pie>
              <Tooltip />
              <Legend content={renderCustomLegend} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    }

    default:
      return (
        <p className="text-red-500">
          ❌ Unknown chart type: {config.graphType}
        </p>
      );
  }
}
