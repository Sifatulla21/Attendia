# **App Name**: Attendia

## Core Features:

- Bi-State Attendance Matrix: Interactive attendance grid with sticky headers, role-number sorting, and dynamic emerald-green 'Present' or coral-red 'Absent' cell toggles.
- Cloud-Synced User Isolation: Google OAuth integration for cross-device synchronization where every record is isolated by the authenticated User UID.
- On-Day Locking Engine: Column-specific lock logic that enables or disables interaction for entire days based on a designated 'On-Day' toggle.
- AI Trend & Absences Tool: Use an AI tool to generate insights from attendance logs, highlighting students with declining regularities or high-risk fine totals.
- Multi-Month Fine Reporter: Comprehensive query interface to generate summaries across custom date ranges and export results as formatted CSV files.
- Individual Student Tracker: Dedicated search tool for roll-number specific historical calendars showing every mark and cumulative fine calculations.
- Conditional Vibration Feedback: Hardware integration that triggers haptic vibration on successful state marking if a specific change pattern is detected and the setting is enabled.

## Style Guidelines:

- Primary Color: Deep Dynamic Teal (#007D8A) used for active tokens and primary call-to-action buttons.
- Theme Palette: Dark mode uses a Deep Charcoal Black (#0A0A0A) background with Off-Black surface gray (#1A1A1A) for container cards.
- Semantic Accents: Amber-Gold (#F7C358) for fine management banners and Vibrant Coral Red (#EC5E5E) for critical destructive actions.
- Font pairing: 'Poppins' (geometric sans-serif) for high-precision headlines and headers; 'PT Sans' (humanist sans-serif) for tabular data and body text for readability.
- Mobile-first horizontal matrix with frozen columns for Roll Numbers and sticky rows for Dates, optimized for rapid touch input.
- Clean minimal icon set for theme toggles (sun/moon), month navigation, and status indicators (checkmark/X).
- Smooth, subtle transition for state toggles and modal expansions to signify database write success without interrupting flow.