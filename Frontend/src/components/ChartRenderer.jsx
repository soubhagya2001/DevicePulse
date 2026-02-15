import React from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart,
  Treemap,
  ResponsiveContainer,
  FunnelChart,
  Funnel,
  RadialBarChart,
  RadialBar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine, // ✅ imported ReferenceLine
} from 'recharts';

// ✅ Custom Legend Renderer
const renderCustomLegend = (props) => {
  const { payload } = props;
  if (!payload) return null;
  return (
    <ul className="flex flex-wrap gap-2 justify-center max-w-full overflow-x-auto">
      {payload.map((entry, index) => (
        <li key={`item-${index}`} className="flex items-center gap-1 text-sm">
          <span className="inline-block w-3 h-3" style={{ backgroundColor: entry.color }} />
          <span className="truncate max-w-[100px]">{entry.value}</span>
        </li>
      ))}
    </ul>
  );
};

// ✅ Utility for Histogram
const preprocessHistogram = (data, xKey, binSize = 10) => {
  if (!data?.length) return [];
  const values = data.map((d) => d[xKey]).filter((v) => typeof v === 'number');
  const min = Math.min(...values);
  const max = Math.max(...values);
  const bins = Math.ceil((max - min) / binSize);
  const result = Array.from({ length: bins }, (_, i) => ({
    range: `${min + i * binSize}-${min + (i + 1) * binSize}`,
    count: 0,
  }));
  values.forEach((v) => {
    const index = Math.min(Math.floor((v - min) / binSize), bins - 1);
    result[index].count += 1;
  });
  return result;
};

export default function ChartRenderer({ config, data }) {
  const defaultColors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7f50', '#0088FE'];
  const getColor = (tag, i) =>
    config.colors?.[tag] ||
    config.colors?.[i] ||
    config.fill ||
    config.stroke ||
    defaultColors[i % defaultColors.length];

  switch (config.graphType) {
    case 'bar':
    case 'line':
    case 'area':
    case 'scatter': {
      const commonProps = { data };
      const chartChildren = config.tags?.map((tag, i) => {
        const childProps = {
          dataKey: tag,
          fill: getColor(tag, i),
          stroke: getColor(tag, i),
        };
        switch (config.graphType) {
          case 'bar':
            return (
              <Bar
                key={tag}
                {...childProps}
                barSize={config.barSize || 30}
                stackId={config.stackId}
              />
            );
          case 'line':
            return (
              <Line
                key={tag}
                {...childProps}
                type={config.lineType || 'monotone'}
                strokeWidth={config.strokeWidth || 2}
                dot={config.showDots ?? true}
              />
            );
          case 'area':
            return (
              <Area
                key={tag}
                {...childProps}
                type={config.areaType || 'monotone'}
                strokeWidth={config.strokeWidth || 2}
              />
            );
          case 'scatter':
            return <Scatter key={tag} {...childProps} />;
          default:
            return null;
        }
      });

      const ChartComponent = {
        bar: BarChart,
        line: LineChart,
        area: AreaChart,
        scatter: ScatterChart,
      }[config.graphType];

      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ChartComponent {...commonProps}>
              <CartesianGrid strokeDasharray={config.gridDash || '3 3'} />
              <XAxis dataKey={config.xKey || 'name'} />
              <YAxis />
              <Tooltip />
              <Legend content={renderCustomLegend} />
              {chartChildren}

              {/* ✅ Reference lines for min/max (only for line charts if config.showMinMax is true) */}
              {config.graphType === 'line' && config.showMinMax && config.tags?.length > 0 && (
                <>
                  {(() => {
                    const minVal = config.minValue;
                    const maxVal = config.maxValue;

                    return (
                      <>
                        <ReferenceLine
                          y={minVal}
                          stroke="red"
                          strokeDasharray="3 3"
                          label={{
                            value: `Min: ${minVal}`,
                            position: 'insideLeft', // changed to insideLeft
                            fill: 'red',
                            fontSize: 12,
                          }}
                        />
                        <ReferenceLine
                          y={maxVal}
                          stroke="green"
                          strokeDasharray="3 3"
                          label={{
                            value: `Max: ${maxVal}`,
                            position: 'insideLeft', // changed to insideLeft
                            fill: 'green',
                            fontSize: 12,
                          }}
                        />
                      </>
                    );
                  })()}
                </>
              )}
            </ChartComponent>
          </ResponsiveContainer>
        </div>
      );
    }

    case 'pie': {
      const latest = data[data.length - 1] || {};
      const pieData = config.tags.map((tag) => ({ name: tag, value: latest[tag] || 0 }));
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
                outerRadius={config.outerRadius || '80%'}
                innerRadius={config.innerRadius || '40%'}
                label={config.showLabels ?? true}
              >
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={getColor(entry.name, i)} />
                ))}
              </Pie>
              <Tooltip />
              <Legend content={renderCustomLegend} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    }

    case 'radar':
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data}>
              <PolarGrid />
              <PolarAngleAxis dataKey={config.xKey || 'name'} />
              <PolarRadiusAxis />
              <Tooltip />
              <Legend content={renderCustomLegend} />
              {config.tags.map((tag, i) => (
                <Radar
                  key={tag}
                  name={tag}
                  dataKey={tag}
                  stroke={getColor(tag, i)}
                  fill={getColor(tag, i)}
                  fillOpacity={0.6}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </div>
      );

    case 'composed':
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray={config.gridDash || '3 3'} />
              <XAxis dataKey={config.xKey || 'name'} />
              <YAxis />
              <Tooltip />
              <Legend content={renderCustomLegend} />
              {config.tags?.map((tag, i) => (
                <Bar
                  key={tag}
                  dataKey={tag}
                  fill={getColor(tag, i)}
                  barSize={config.barSize || 30}
                />
              ))}
              {config.lineTags?.map((tag, i) => (
                <Line
                  key={tag}
                  dataKey={tag}
                  stroke={getColor(tag, i)}
                  strokeWidth={config.strokeWidth || 2}
                />
              ))}
              {config.areaTags?.map((tag, i) => (
                <Area key={tag} dataKey={tag} stroke={getColor(tag, i)} fill={getColor(tag, i)} />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      );

    case 'treemap':
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={data}
              dataKey={config.valueKey || 'value'}
              nameKey={config.nameKey || 'name'}
              stroke="#fff"
              fill={config.fill || '#8884d8'}
            />
          </ResponsiveContainer>
        </div>
      );

    case 'funnel':
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <FunnelChart>
              <Tooltip />
              <Legend content={renderCustomLegend} />
              <Funnel
                dataKey={config.valueKey || 'value'}
                data={data}
                nameKey={config.nameKey || 'name'}
                isAnimationActive
              />
            </FunnelChart>
          </ResponsiveContainer>
        </div>
      );

    case 'radialbar':
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              innerRadius="10%"
              outerRadius="80%"
              data={data}
              startAngle={180}
              endAngle={0}
            >
              <Tooltip />
              <Legend content={renderCustomLegend} />
              <RadialBar
                minAngle={15}
                background
                dataKey={config.valueKey || 'value'}
                fill={config.fill || '#8884d8'}
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
      );

    case 'histogram': {
      const histData = preprocessHistogram(data, config.xKey || 'value', config.binSize || 10);
      return (
        <div className="w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={histData}>
              <CartesianGrid strokeDasharray={config.gridDash || '3 3'} />
              <XAxis dataKey="range" />
              <YAxis />
              <Tooltip />
              <Legend content={renderCustomLegend} />
              <Bar dataKey="count" fill={config.fill || '#8884d8'} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      );
    }

    case 'value_viewer': {
      const latest = data[data.length - 1] || {};
      return (
        <div className="w-full flex-1 flex flex-col items-center justify-center p-2">
          <div className="grid grid-cols-1 gap-3 w-full max-w-sm">
            {config.tags?.map((tag) => {
              const val = latest[tag];
              const displayVal = val !== undefined ? (isNaN(parseFloat(val)) ? val : parseFloat(val).toFixed(2)) : "N/A";
              return (
                <div
                  key={tag}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    {/* <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getColor(tag, i) }} /> */}
                    <span className="text-sm font-semibold text-gray-600 truncate max-w-[250px]">{tag}</span>
                  </div>
                  <span className="text-xl font-bold text-blue-600 font-mono">
                    {displayVal}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    default:
      return <p className="text-red-500">❌ Unknown chart type: {config.graphType}</p>;
  }
}
