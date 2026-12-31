# Prodify

# Frontend Architecture

Version 1.0

---

# Purpose

This document defines the frontend architecture for Prodify.

The frontend is responsible for:

- Presenting data
- User interaction
- Form handling
- State management
- API communication
- Navigation
- Responsive layouts

The frontend must never contain business logic.

All calculations, analytics, and statistics belong to the backend.

---

# Architecture Philosophy

Prodify follows Feature-Based Architecture.

Every feature owns its own UI, hooks, services and types.

Avoid organizing code by file type.

Instead organize by business feature.

---

# Technology Stack

React (Vite)

TypeScript

Tailwind CSS

shadcn/ui

React Router

Axios

React Hook Form

Zod

TanStack Query

Recharts

Framer Motion

Lucide Icons

---

# Folder Structure

frontend/

src/

app/

core/

features/

shared/

assets/

types/

main.tsx

---

# App Folder

Contains application-wide configuration.

Files

router.tsx

providers.tsx

theme.ts

App.tsx

---

# Core

Contains reusable infrastructure.

api/

axios.ts

auth.ts

hooks/

storage/

constants/

config/

---

# Features

Each feature owns everything related to itself.

Example

features/

dashboard/

activities/

analytics/

goals/

auth/

settings/

---

Example Feature

features/

activities/

components/

pages/

hooks/

services/

types/

utils/

index.ts

Everything required by Activities stays inside Activities.

---

# Shared

Reusable UI.

Buttons

Cards

Inputs

Dialogs

Charts

Tables

Empty States

Loading Components

Toast

Theme Components

---

# Routing

/

Landing Page

/login

Dashboard

/activities

/analytics

/goals

/settings

Use React Router.

Protected routes require authentication.

---

# State Management

Avoid Redux.

Use

TanStack Query

Server State

React Context

Authentication

Theme

Local UI State

React State

This keeps complexity low.

---

# API Communication

Use Axios.

Never call APIs directly inside components.

Create service files.

Example

features/

activities/

services/

activityService.ts

---

# Forms

Use

React Hook Form

+

Zod Validation

Never use uncontrolled forms.

---

# Charts

Charts consume backend responses only.

Never calculate values inside React.

Responsibilities

Display

Animation

Interaction

Tooltips

Filtering

Nothing else.

---

# Dashboard

Responsibilities

Display

Summary Cards

Charts

Recent Activities

Goal Progress

Quick Actions

Never calculate statistics.

---

# Activities

Responsibilities

Timeline

Create Activity

Edit Activity

Delete Activity

Filtering

Search

---

# Analytics

Responsibilities

Study Charts

Coding Charts

Heatmap

Pie Charts

Comparison Charts

Filter Selection

---

# Goals

Responsibilities

Create

Update

Delete

Progress

History

---

# Authentication

Login

Register

Protected Routes

Logout

Remember Me

Token Refresh (future)

---

# Error Handling

Error Boundary

Toast Notifications

Retry Buttons

Meaningful Messages

---

# Loading States

Skeleton Loaders

Optimistic Updates

Spinners only when necessary.

---

# Responsive Design

Desktop First

Tablet Support

Mobile Browser Friendly

No separate mobile application.

---

# Theme

Dark Mode

Version 1

Light Mode

Future

---

# Component Rules

Components should be

Small

Reusable

Composable

Never exceed one responsibility.

---

# Naming Conventions

PascalCase

Components

camelCase

Variables

Feature folders

lowercase

---

# Performance

Lazy Loading

Code Splitting

Memoization when necessary

Avoid unnecessary renders.

---

# Accessibility

Keyboard Support

ARIA Labels

Visible Focus States

Semantic HTML

---

# Frontend Rules

Never duplicate backend logic.

Never calculate analytics.

Never hardcode API URLs.

Never fetch inside UI components.

Always use services.

Always use TypeScript.

---

# Final Frontend Philosophy

The frontend should feel effortless.

Users should never think about the interface.

They should only think about their progress.

Every interaction should reinforce

Track.

Analyze.

Improve.