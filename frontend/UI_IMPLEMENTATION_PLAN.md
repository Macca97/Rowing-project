# UI Implementation Plan

This document outlines the plan for implementing the new UI design from `/temp` while maintaining the current functionality of the frontend.

## Implementation Checklist

### 1. Layout Structure
- [x] Implement responsive grid layout with main content and sidebar
- [x] Update container styles and spacing
- [x] Implement dark theme color scheme

### 2. Header Component
- [x] Create modern dashboard header with logo and time display
- [x] Migrate header content from RaceDashboard to new DashboardHeader

### 3. Metrics Display
- [x] Redesign metrics cards with icons and improved visualization
  - [x] Add icons from Lucide React library
  - [x] Update card layout to match new design
  - [x] Implement trend indicators
- [x] Integrate current metrics data with new design
  - [x] Maintain connection to RowingDataContext
  - [x] Format values consistent with current implementation
- [x] Add trend indicators for metrics where appropriate

### 4. Force/Power Curve
- [x] Update D3-based PowerCurveChart to match new ForceCurve design
  - [x] Modernize chart styling
  - [x] Add labeled axes for stroke position
  - [x] Add optimal force reference line
- [x] Implement responsive container for the chart
- [x] Update colors and styling to match new theme

### 5. Video Feed
- [ ] Replace VideoPlaceholder with LiveVideoFeed component
- [ ] Add video controls (play/pause, fullscreen)
- [ ] Implement overlay for annotations and live indicator

### 6. Progress Bar
- [x] Create new progress bar with milestone indicators
- [x] Integrate with current distance/goal metrics
- [x] Add visual indicators for progress and targets

### 7. AI Coaching Component
- [x] Redesign BedrockCoach to match CoachingSubtitles design
- [x] Implement chat-like message display with animation
- [x] Add mute/unmute toggle for speech synthesis

### 8. Navigation
- [ ] Update navigation component to match new design system
- [ ] Maintain current routing functionality

### 9. UI Components Library
- [ ] Implement necessary UI components from `/temp/components/ui/`
- [ ] Ensure component consistency across the application

### 10. Theme Integration
- [ ] Implement ThemeProvider from new design
- [ ] Apply consistent color scheme and styling

### 11. Responsive Design
- [ ] Ensure UI works across different screen sizes
- [ ] Implement appropriate breakpoints for layout changes

### 12. Data Integration
- [ ] Ensure all existing WebSocket data continues to flow to new components
- [ ] Maintain all current functionality while updating UI

## Implementation Progress

### Completed
- Fixed TailwindCSS configuration issues by installing Tailwind 3.3.3
- Updated postcss.config.js to use standard plugin format
- Added missing utilities to tailwind.config.js
- Installed Lucide React library for icons
- Implemented MetricsDisplay redesign with icons and trend indicators
  - Added colored icons for each metric type
  - Implemented trend indicators showing metric changes
  - Maintained compatibility with existing data context
  - Added percentage display for distance progress
- Enhanced PowerCurveChart with modern styling and features
  - Added labeled X and Y axes with Catch/Finish positions
  - Implemented optimal force curve as gold sine wave
  - Made chart fully responsive with automatic resizing
  - Improved visual appearance with proper color scheme
- Redesigned BedrockCoach component with modern UI
  - Implemented chat-like interface with message bubbles
  - Added word-by-word animation for coaching messages
  - Created message history with fade-out effect
  - Added proper mute/unmute toggle for speech synthesis
- Added modern progress bar with milestone indicators
  - Created visual milestones with flag and trophy icons
  - Added animated position indicator for current progress
  - Used gradient fill with smooth transitions
  - Auto-generated appropriate milestone intervals based on distance

### In Progress
- None currently

## Implementation Strategy

The implementation will be done iteratively, starting with the foundational layout and theme, then moving to individual components. This approach ensures that existing functionality is preserved throughout the UI update process.

Each component will be updated one by one, maintaining the current data flow and functionality while adopting the new visual design. Testing will be performed after each component update to ensure continued functionality.