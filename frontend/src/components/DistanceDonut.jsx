// UNUSED COMPONENT - Distance donut is no longer used in the application
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { useTheme } from '../context/ThemeContext';

export default ({ current, goal = 100 }) => {
  const chartRef = useRef();
  const size = 120;
  const thickness = 15;
  const theme = useTheme(); // Access the current theme
  
  useEffect(() => {
    if (!chartRef.current) return;

    // Clear previous chart
    d3.select(chartRef.current).selectAll('*').remove();

    // Calculate the percentage for countdown scenario (remaining distance)
    // Distance is already a whole number from context
    const remaining = goal - current;
    const percentage = Math.min((remaining / goal) * 100, 100);

    // Setup svg
    const svg = d3.select(chartRef.current)
      .append('svg')
      .attr('width', size)
      .attr('height', size)
      .append('g')
      .attr('transform', `translate(${size / 2},${size / 2})`);

    // Create arc generator
    const arc = d3.arc()
      .innerRadius(size / 2 - thickness)
      .outerRadius(size / 2)
      .startAngle(0)
      .cornerRadius(5);

    // Background arc
    svg.append('path')
      .datum({ endAngle: 2 * Math.PI })
      .style('fill', '#e6e6e6')
      .attr('d', arc);

    // Foreground arc
    const foregroundArc = svg.append('path')
      .datum({ endAngle: 0 })
      .style('fill', '#2196f3')
      .attr('d', arc);

    // Add text in the center
    const text = svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .style('font-size', '1.5em')
      .style('font-weight', 'bold')
      .style('fill', theme.theme === 'dark' ? 'white' : 'black');
      

    // Animate the arc
    // Foreground arc - remove transition
    foregroundArc
    .attr('d', arc({ endAngle: 2 * Math.PI * (percentage / 100) }));

    // Text - update directly without animation
    text.text(`${remaining}m`);

    // foregroundArc
    //   .transition()
    //   // .duration(750)
    //   .attrTween('d', function(d) {
    //     const interpolate = d3.interpolate(d.endAngle, 2 * Math.PI * (percentage / 100));
    //     return function(t) {
    //       d.endAngle = interpolate(t);
    //       return arc(d);
    //     };
    //   });

    // // Animate the text (showing remaining distance for countdown)
    // text.transition()
    //   // .duration(750)
    //   .tween('text', function() {
    //     const interpolate = d3.interpolate(0, remaining);
    //     return function(t) {
    //       this.textContent = `${Math.round(interpolate(t))}m`;
    //     };
    //   });

  }, [current, goal]);

  return <div ref={chartRef}></div>;
};
