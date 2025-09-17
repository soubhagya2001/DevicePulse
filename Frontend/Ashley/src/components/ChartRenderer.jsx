import React, { useRef, useEffect, useState } from "react";
import {
  BarChart, Bar,
  LineChart, Line,
  PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid,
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
  const chartRef = useRef(null);
  const [chartWidth, setChartWidth] = useState(500);

  // ✅ Resize Handling
  useEffect(() => {
    const updateWidth = () => {
      if (chartRef.current) {
        const width = chartRef.current.offsetWidth;
        setChartWidth(Math.min(width, config.maxWidth || 500));
      }
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [config.maxWidth]);

  // ✅ Defaults
  const defaultColors = ["#8884d8", "#82ca9d", "#ffc658", "#ff7f50", "#0088FE"];
  const getColor = (tag, i) =>
    config.colors?.[tag] ||
    config.colors?.[i] ||
    config.fill ||
    config.stroke ||
    defaultColors[i % defaultColors.length];

  const commonProps = {
    width: chartWidth,
    height: config.height || 300,
    data,
  };

  // ✅ Chart Switch
  switch (config.graphType) {
    case "bar":
      return (
        <div ref={chartRef} className="w-full">
          <BarChart {...commonProps}>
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
        </div>
      );

    case "line":
      return (
        <div ref={chartRef} className="w-full">
          <LineChart {...commonProps}>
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
        </div>
      );

    case "pie": {
      const latest = data[data.length - 1] || {};
      const pieData = config.tags.map((tag) => ({
        name: tag,
        value: latest[tag] || 0,
      }));
      return (
        <div ref={chartRef} className="w-full">
          <PieChart {...commonProps}>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={config.outerRadius || 100}
              innerRadius={config.innerRadius || 0}
              label={config.showLabels ?? true}
            >
              {pieData.map((entry, i) => (
                <Cell key={`cell-${i}`} fill={getColor(entry.name, i)} />
              ))}
            </Pie>
            <Tooltip />
            <Legend content={renderCustomLegend} />
          </PieChart>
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
