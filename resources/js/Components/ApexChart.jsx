import { useEffect, useRef } from 'react';
import ApexCharts from 'apexcharts';
import { useTheme } from '../lib/ThemeContext';

export default function ApexChart({ options, className, id }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    if (!containerRef.current) {
      return undefined;
    }

    const axisColor = isDark ? '#98A2B3' : '#667085';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EAECF0';

    const themedOptions = {
      ...options,
      chart: {
        background: 'transparent',
        ...(options.chart || {}),
        foreColor: axisColor,
      },
      theme: {
        mode: isDark ? 'dark' : 'light',
        ...(options.theme || {}),
      },
      grid: {
        borderColor: gridColor,
        strokeDashArray: 4,
        ...(options.grid || {}),
      },
      xaxis: {
        ...(options.xaxis || {}),
        labels: {
          style: { colors: axisColor, fontSize: '12px' },
          ...(options.xaxis?.labels || {}),
        },
      },
      yaxis: {
        ...(options.yaxis || {}),
        labels: {
          style: { colors: axisColor, fontSize: '12px' },
          ...(options.yaxis?.labels || {}),
        },
      },
      tooltip: {
        theme: isDark ? 'dark' : 'light',
        ...(options.tooltip || {}),
      },
    };

    chartRef.current = new ApexCharts(containerRef.current, themedOptions);
    chartRef.current.render();

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(options), isDark]);

  return <div id={id} ref={containerRef} className={className} />;
}
