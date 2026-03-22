import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';
import * as d3 from 'd3';
import { useRowingData } from '../context/RowingDataContext';
import './PowerCurveChart.css';

const PowerCurveChart = ({ playerId }) => {
  const { rowingData } = useRowingData(playerId);
  const svgRef = useRef();
  const containerRef = useRef();
  const [persistedForceCurve, setPersistedForceCurve] = useState([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Use layout effect to measure container size
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    
    const updateDimensions = () => {
      // Use getBoundingClientRect for more accurate measurements
      const rect = containerRef.current.getBoundingClientRect();
      setDimensions({ 
        width: rect.width, 
        height: rect.height 
      });
      // console.log("Container dimensions:", rect.width, rect.height);
    };

    // Initial measurement
    updateDimensions();
    
    // Add resize listener
    const resizeObserver = new ResizeObserver(updateDimensions);
    resizeObserver.observe(containerRef.current);
    
    // Also listen for window resize events
    window.addEventListener('resize', updateDimensions);
    
    // Cleanup
    return () => {
      if (containerRef.current) {
        resizeObserver.unobserve(containerRef.current);
      }
      window.removeEventListener('resize', updateDimensions);
    };
  }, []);

  useEffect(() => {
    // If valid force curve data arrives, persist it
    if (rowingData && rowingData.forceCurve && rowingData.forceCurve.length > 0) {
      setPersistedForceCurve(rowingData.forceCurve);
    }
    
    // If no data at all or dimensions not yet set, return
    if (!rowingData || dimensions.width === 0) return;
    
    // Use persisted data or current data (whichever is available)
    const data = (rowingData.forceCurve && rowingData.forceCurve.length > 0) 
      ? rowingData.forceCurve 
      : persistedForceCurve;
    
    // Calculate responsive margins based on container size
    const margin = { 
      top: Math.max(10, dimensions.height * 0.05), 
      right: Math.max(20, dimensions.width * 0.07),
      bottom: Math.max(30, dimensions.height * 0.12),
      left: Math.max(40, dimensions.width * 0.07) // Ensure enough room for y-axis labels
    };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    const driveColor = "#FF4F00"
    const recoveryColor = "#007bff"

    // Clear the SVG to properly handle resizing
    d3.select(svgRef.current).selectAll("*").remove();

    // Select or create SVG with the new dimensions
    // Use viewBox for better scaling behavior instead of fixed width/height
    const svg = d3.select(svgRef.current)
      .attr('width', '100%')
      .attr('height', '100%')
      .attr('viewBox', `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    // Calculate responsive font sizes based on container dimensions
    const axisFontSize = Math.max(12, Math.min(18, dimensions.width / 40));
    const labelFontSize = Math.max(10, Math.min(16, dimensions.width / 45));
    
    // Add global styles for responsive font sizes only
    svg.append('style').text(`
      .x-axis text, .y-axis text {
        font-size: ${axisFontSize}px;
      }
      .x-axis-label, .y-axis-label {
        font-size: ${labelFontSize}px;
      }
    `);

    // Create the transform group
    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Create gradient definitions for drive and recovery phases
    const defs = g.append('defs');
    
    // Drive phase gradient
    const driveGradient = defs.append('linearGradient')
      .attr('id', 'drive-gradient')
      .attr('x1', '0%')
      .attr('x2', '0%')
      .attr('y1', '0%')
      .attr('y2', '100%');

    driveGradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', driveColor)
      .attr('stop-opacity', 0.4);

    driveGradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', driveColor)
      .attr('stop-opacity', 0);
      
    // Recovery phase gradient
    const recoveryGradient = defs.append('linearGradient')
      .attr('id', 'recovery-gradient')
      .attr('x1', '0%')
      .attr('x2', '0%')
      .attr('y1', '0%')
      .attr('y2', '100%');

    recoveryGradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', recoveryColor)
      .attr('stop-opacity', 0.4);

    recoveryGradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', recoveryColor)
      .attr('stop-opacity', 0);

    
    // Create scales
    const xScale = d3.scaleLinear()
      .domain([0, data.length - 1])
      .range([0, width]);

    // Ensure we have a reasonable domain for our y-axis
    // Always include 200 for our optimal curve, but scale up if actual data exceeds it
    const dataMax = d3.max(data) || 0;
    // Use either 20% above the max data value or 220, whichever is larger
    const maxYValue = Math.max(dataMax * 1.2, 220);
    
    // Create y-scale that ensures the entire chart fits in the container
    const yScale = d3.scaleLinear()
      .domain([0, maxYValue])
      .range([height, 0])
      .nice(); // Rounds the scale to nice round numbers

    // Find the maximum force point
    const maxForceIndex = data.indexOf(Math.max(...data));

    // Create line generators for drive and recovery phases
    const driveLine = d3.line()
      .x((d, i) => xScale(i))
      .y(d => yScale(d))
      .curve(d3.curveMonotoneX);

    const recoveryLine = d3.line()
      .x((d, i) => xScale(i + maxForceIndex))
      .y(d => yScale(d))
      .curve(d3.curveMonotoneX);

    // Create drive phase data (from start to max force)
    const driveData = data.slice(0, maxForceIndex + 1);

    // Create recovery phase data (from max force to end)
    const recoveryData = data.slice(maxForceIndex);

    // Create drive phase line path
    const drivePath = g.append('path')
      .attr('class', 'drive-line')
      .datum(driveData)
      .attr('fill', 'none')
      .attr('stroke', driveColor)
      .attr('stroke-width', 2)
      .attr('d', driveLine);

    // Create recovery phase line path
    const recoveryPath = g.append('path')
      .attr('class', 'recovery-line')
      .datum(recoveryData)
      .attr('fill', 'none')
      .attr('stroke', recoveryColor)
      .attr('stroke-width', 2)
      .attr('d', recoveryLine);

    // For animation calculations - use drive path length
    const drivePNode = drivePath.node() || drivePath.nodes()[0];
    const recoveryPNode = recoveryPath.node() || recoveryPath.nodes()[0];
    const driveLength = drivePNode ? drivePNode.getTotalLength() : 0;
    const recoveryLength = recoveryPNode ? recoveryPNode.getTotalLength() : 0;

    // Calculate total length for animation
    const totalLength = driveLength + recoveryLength;
    
    function draw() {
      // Animate the drive path
      drivePath
          .attr("stroke-dasharray", driveLength + " " + driveLength)
          .attr("stroke-dashoffset", driveLength)
          .transition()
          .ease(d3.easeLinear)
          .attr("stroke-dashoffset", 0)
          .duration(300)
          .on("end", () => {
            // After drive path animation completes, animate recovery path
            recoveryPath
              .attr("stroke-dasharray", recoveryLength + " " + recoveryLength)
              .attr("stroke-dashoffset", recoveryLength)
              .transition()
              .ease(d3.easeLinear)
              .attr("stroke-dashoffset", 0)
              .duration(200);
          });
    }

    draw()

    // Update axes with transitions
    const xAxis = g.select('.x-axis');
    if (xAxis.empty()) {
      g.append('g')
        .attr('class', 'x-axis')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(xScale)
          .ticks(3)
          .tickFormat((d, i) => i === 0 ? 'Catch' : i === 1 ? 'Drive' : i === 2 ? 'Finish' : ''));
        
      // Add X-axis label
      g.append('text')
        .attr('class', 'x-axis-label')
        .attr('x', width / 2)
        .attr('y', height + margin.bottom - 15)
        .text('Stroke Position');
    } else {
      xAxis.transition()
        .duration(750)
        .call(d3.axisBottom(xScale)
          .ticks(3)
          .tickFormat((d, i) => i === 0 ? 'Catch' : i === 1 ? 'Drive' : i === 2 ? 'Finish' : ''));
    }

    // Calculate appropriate number of ticks based on container height
    const yTickCount = Math.max(3, Math.min(6, Math.floor(height / 60)));
    
    const yAxis = g.select('.y-axis');
    if (yAxis.empty()) {
      g.append('g')
        .attr('class', 'y-axis')
        .call(d3.axisLeft(yScale)
          .ticks(yTickCount)
          .tickFormat(d => d)); // Format to avoid scientific notation
        
      // Add Y-axis label
      g.append('text')
        .attr('class', 'y-axis-label')
        .attr('transform', 'rotate(-90)')
        .attr('x', -height / 2)
        .attr('y', -margin.left + 20)
        .text('Force (N)');
    } else {
      yAxis.transition()
        .duration(750)
        .call(d3.axisLeft(yScale)
          .ticks(yTickCount)
          .tickFormat(d => d)); // Format to avoid scientific notation
    }

    // Create area generators for drive and recovery phases
    const driveArea = d3.area()
      .x((d, i) => xScale(i))
      .y0(height)  // This sets the bottom of the area
      .y1(d => yScale(d))  // This sets the top of the area
      .curve(d3.curveMonotoneX);
      
    const recoveryArea = d3.area()
      .x((d, i) => xScale(i + maxForceIndex))
      .y0(height)  // This sets the bottom of the area
      .y1(d => yScale(d))  // This sets the top of the area
      .curve(d3.curveMonotoneX);
      
    // Create drive area path
    const driveAreaPath = g.append('path')
      .attr('class', 'drive-area')
      .datum(driveData)
      .attr('fill', 'url(#drive-gradient)') // Use the drive gradient
      .attr('d', driveArea);

    // Create recovery area path
    const recoveryAreaPath = g.append('path')
      .attr('class', 'recovery-area')
      .datum(recoveryData)
      .attr('fill', 'url(#recovery-gradient)') // Use the recovery gradient
      .attr('d', recoveryArea);
    
    function drawpath() {
      // Animate drive area path
      driveAreaPath
        .attr("stroke-dasharray", driveLength + " " + driveLength)
        .attr("stroke-dashoffset", driveLength)
        .transition()
        .ease(d3.easeLinear)
        .attr("stroke-dashoffset", 0)
        .duration(300)
        .on("end", () => {
          // After drive area completes, animate recovery area
          recoveryAreaPath
            .attr("stroke-dasharray", recoveryLength + " " + recoveryLength)
            .attr("stroke-dashoffset", recoveryLength)
            .transition()
            .ease(d3.easeLinear)
            .attr("stroke-dashoffset", 0)
            .duration(200);
        });
    }
    drawpath()

    // Create the optimal curve with known coordinates
    // We'll use a fixed pattern but scale it to our container
    const peakPosition = width * 0.33; // Peak at 1/3 of width
    
    // Use a fixed value (200) and let the yScale handle the mapping to pixels
    const optimalCurvePoints = [
      { x: 0, y: 0 }, // Start point
      { x: 0.05, y: 30 }, // First control point 
      { x: 0.33, y: 200 }, // Peak
      { x: 0.66, y: 70 }, // Trailing portion
      { x: 1, y: 0 } // End point
    ];
    
    // Map these points to our scales
    const scaledPoints = optimalCurvePoints.map(pt => ({
      x: xScale(pt.x * (data.length - 1)),
      y: yScale(pt.y)
    }));
    
    // Create an SVG path using these points
    const optimalCurvePath = d3.line()
      .x(d => d.x)
      .y(d => d.y)
      .curve(d3.curveCardinal)(scaledPoints);
    
    g.append('path')
      .attr('d', optimalCurvePath)
      .attr('fill', 'none')
      .attr('stroke', '#FFD700') // Gold color
      .attr('stroke-width', 2.5) // Thinner line
      .attr('stroke-dasharray', '10 4');

    // Calculate responsive font size for optimal label
    const optimalLabelSize = Math.max(14, Math.min(18, dimensions.width / 35));
    const labelOffset = Math.max(8, optimalLabelSize * 0.7); // Dynamic offset based on font size
    
    // Reference line label - positioned relative to the curve peak
    g.append('text')
      .attr('class', 'reference-label')
      .attr('x', scaledPoints[2].x) // Position at the peak (3rd point in our array)
      .attr('y', scaledPoints[2].y - labelOffset) // Position above the peak
      .attr('font-size', `${optimalLabelSize}px`) // Responsive font size
      .text('Optimal');

  }, [rowingData, dimensions, persistedForceCurve]);

  return (
    <div ref={containerRef} className="force-curve-container" style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg ref={svgRef} width="100%" height="100%" preserveAspectRatio="xMidYMid meet"></svg>
    </div>
  );
};

export default PowerCurveChart;