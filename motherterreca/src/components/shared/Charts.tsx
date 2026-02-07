import React, { useState, useEffect } from 'react';

interface ChartData {
  label: string;
  value: number;
  color?: string;
}

interface LineChartProps {
  data: ChartData[];
  width?: number;
  height?: number;
  showGrid?: boolean;
  animated?: boolean;
}

export const LineChart: React.FC<LineChartProps> = ({ 
  data, 
  width = 400, 
  height = 300, 
  showGrid = true,
  animated = true 
}) => {
  const [animatedData, setAnimatedData] = useState<ChartData[]>([]);

  useEffect(() => {
    if (animated) {
      // Animate data in
      setAnimatedData(data.map(d => ({ ...d, value: 0 })));
      setTimeout(() => setAnimatedData(data), 100);
    } else {
      setAnimatedData(data);
    }
  }, [data, animated]);

  const maxValue = Math.max(...data.map(d => d.value)) || 1; // Prevent 0 maxValue
  const padding = 40;
  const chartWidth = width - 2 * padding;
  const chartHeight = height - 2 * padding;

  const getY = (value: number) => {
    const y = height - padding - (value / maxValue) * chartHeight;
    return isFinite(y) ? y : height - padding;
  };
  const getX = (index: number) => {
    const x = padding + (index / Math.max(data.length - 1, 1)) * chartWidth;
    return isFinite(x) ? x : padding;
  };

  return (
    <div className="chart-container">
      <svg width={width} height={height} className="line-chart">
        {/* Grid lines */}
        {showGrid && (
          <g className="grid">
            {[0, 0.25, 0.5, 0.75, 1].map(ratio => (
              <line
                key={ratio}
                x1={padding}
                y1={getY(maxValue * ratio)}
                x2={width - padding}
                y2={getY(maxValue * ratio)}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {/* Chart line */}
        <path
          d={`M ${animatedData.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' L ')}`}
          fill="none"
          stroke="#000000"
          strokeWidth="3"
          className="chart-line"
        />

        {/* Data points */}
        {animatedData.map((d, i) => (
          <circle
            key={i}
            cx={getX(i)}
            cy={getY(d.value)}
            r="4"
            fill="#000000"
            className="data-point"
          />
        ))}

        {/* Labels */}
        {data.map((d, i) => (
          <text
            key={i}
            x={getX(i)}
            y={height - 10}
            textAnchor="middle"
            fontSize="12"
            fill="#718096"
          >
            {d.label}
          </text>
        ))}

        {/* Y-axis labels */}
        {[0, 0.5, 1].map(ratio => (
          <text
            key={ratio}
            x={30}
            y={getY(maxValue * ratio) + 4}
            textAnchor="end"
            fontSize="12"
            fill="#718096"
          >
            {Math.round(maxValue * ratio)}
          </text>
        ))}
      </svg>
    </div>
  );
};

interface BarChartProps {
  data: ChartData[];
  width?: number;
  height?: number;
  horizontal?: boolean;
}

export const BarChart: React.FC<BarChartProps> = ({ 
  data, 
  width = 400, 
  height = 300,
  horizontal = false 
}) => {
  const [animatedData, setAnimatedData] = useState<ChartData[]>([]);

  useEffect(() => {
    setAnimatedData(data.map(d => ({ ...d, value: 0 })));
    setTimeout(() => setAnimatedData(data), 100);
  }, [data]);

  const maxValue = Math.max(...data.map(d => d.value)) || 1; // Prevent 0 maxValue
  const padding = 40;
  const chartWidth = width - 2 * padding;
  const chartHeight = height - 2 * padding;
  const barWidth = chartWidth / Math.max(data.length, 1) * 0.8;

  return (
    <div className="chart-container">
      <svg width={width} height={height} className="bar-chart">
        {animatedData.map((d, i) => {
          const barHeight = (d.value / maxValue) * chartHeight;
          const x = padding + (i * chartWidth / Math.max(data.length, 1)) + (chartWidth / Math.max(data.length, 1) - barWidth) / 2;
          const y = height - padding - barHeight;

          // Ensure all values are valid numbers
          if (!isFinite(barHeight) || !isFinite(x) || !isFinite(y)) {
            return null;
          }

          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 0)}
                fill={d.color || '#000000'}
                className="chart-bar"
                rx="4"
              />
              <text
                x={x + barWidth / 2}
                y={height - 10}
                textAnchor="middle"
                fontSize="12"
                fill="#718096"
              >
                {d.label}
              </text>
              <text
                x={x + barWidth / 2}
                y={y - 5}
                textAnchor="middle"
                fontSize="11"
                fill="#4a5568"
                fontWeight="600"
              >
                {d.value}
              </text>
            </g>
          );
        }).filter(Boolean)}
      </svg>
    </div>
  );
};

interface PieChartProps {
  data: ChartData[];
  size?: number;
  showLabels?: boolean;
}

export const PieChart: React.FC<PieChartProps> = ({ 
  data, 
  size = 300,
  showLabels = true 
}) => {
  const [animatedData, setAnimatedData] = useState<ChartData[]>([]);

  useEffect(() => {
    setAnimatedData(data.map(d => ({ ...d, value: 0 })));
    setTimeout(() => setAnimatedData(data), 200);
  }, [data]);

  const total = animatedData.reduce((sum, d) => sum + d.value, 0);
  
  // Prevent division by zero and NaN values
  if (total === 0) {
    return (
      <div className="chart-container">
        <div style={{ 
          width: size, 
          height: size, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          fontSize: '14px',
          color: '#718096'
        }}>
          No data to display
        </div>
      </div>
    );
  }

  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size / 2 - 20;

  let currentAngle = 0;
  const colors = ['#000000', '#4a5568', '#718096', '#a0aec0', '#cbd5e0'];

  return (
    <div className="chart-container">
      <svg width={size} height={size} className="pie-chart">
        {animatedData.map((d, i) => {
          const angle = (d.value / total) * 2 * Math.PI;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          
          // Ensure angles are valid numbers
          if (!isFinite(angle) || !isFinite(startAngle) || !isFinite(endAngle)) {
            return null;
          }
          
          const x1 = centerX + radius * Math.cos(startAngle);
          const y1 = centerY + radius * Math.sin(startAngle);
          const x2 = centerX + radius * Math.cos(endAngle);
          const y2 = centerY + radius * Math.sin(endAngle);
          
          // Ensure coordinates are valid numbers
          if (!isFinite(x1) || !isFinite(y1) || !isFinite(x2) || !isFinite(y2)) {
            return null;
          }
          
          const largeArcFlag = angle > Math.PI ? 1 : 0;
          
          const pathData = [
            `M ${centerX.toFixed(2)} ${centerY.toFixed(2)}`,
            `L ${x1.toFixed(2)} ${y1.toFixed(2)}`,
            `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
            'Z'
          ].join(' ');
          
          currentAngle += angle;

          return (
            <path
              key={i}
              d={pathData}
              fill={d.color || colors[i % colors.length]}
              stroke="#fff"
              strokeWidth="2"
              className="pie-slice"
            />
          );
        }).filter(Boolean)}

        {/* Center circle for donut effect */}
        <circle
          cx={centerX}
          cy={centerY}
          r={radius * 0.4}
          fill="white"
          stroke="#e2e8f0"
          strokeWidth="1"
        />

        {/* Center text */}
        <text
          x={centerX}
          y={centerY - 5}
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
          fill="#2d3748"
        >
          Total
        </text>
        <text
          x={centerX}
          y={centerY + 15}
          textAnchor="middle"
          fontSize="18"
          fontWeight="700"
          fill="#000000"
        >
          {total}
        </text>
      </svg>

      {/* Legend */}
      {showLabels && (
        <div className="chart-legend">
          {data.map((d, i) => (
            <div key={i} className="legend-item">
              <div
                className="legend-color"
                style={{ backgroundColor: d.color || colors[i % colors.length] }}
              ></div>
              <span className="legend-label">{d.label}</span>
              <span className="legend-value">{d.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    type: 'increase' | 'decrease';
  };
  icon?: string;
  color?: string;
  trend?: ChartData[];
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  icon,
  color = '#000000',
  trend
}) => {
  return (
    <div className="stat-card">
      <div className="stat-header">
        <div className="stat-title">{title}</div>
        {icon && <div className="stat-icon">{icon}</div>}
      </div>
      
      <div className="stat-value" style={{ color }}>
        {value}
      </div>

      {change && (
        <div className={`stat-change ${change.type}`}>
          <span className="change-icon">
            {change.type === 'increase' ? '↗' : '↘'}
          </span>
          <span className="change-value">
            {Math.abs(change.value)}%
          </span>
          <span className="change-label">
            vs last period
          </span>
        </div>
      )}

      {trend && trend.length > 0 && (
        <div className="stat-trend">
          <LineChart 
            data={trend} 
            width={120} 
            height={40} 
            showGrid={false}
            animated={true}
          />
        </div>
      )}
    </div>
  );
};