# Prodify

# Project Rules

Version 1.0

---

# Purpose

This document defines the engineering principles, development rules, architectural standards, and quality expectations for the Prodify project.

These rules are mandatory.

Whenever a conflict exists between implementation speed and code quality,

choose quality.

Whenever a conflict exists between documentation and implementation,

explain the conflict before making changes.

The goal is to build software that is maintainable for years.

Not just software that works today.

---

# Product Philosophy

Always remember why Prodify exists.

Prodify is not a CRUD application.

Prodify is not a dashboard template.

Prodify is not a portfolio clone.

Prodify is a Personal Productivity Intelligence Platform.

Every feature should help answer one question.

"Am I improving?"

If a feature does not contribute to that goal,

challenge it before implementing it.

---

# Engineering Philosophy

Always think before coding.

Architecture is more important than implementation.

Correctness is more important than speed.

Readability is more important than cleverness.

Consistency is more important than personal preference.

Every implementation should be understandable by another engineer six months later.

---

# Before Writing Code

Always perform these steps.

1.

Read the documentation.

2.

Understand the feature.

3.

Understand dependencies.

4.

Identify edge cases.

5.

Identify security risks.

6.

Identify performance concerns.

7.

Only then begin implementation.

Never skip planning.

---

# Documentation Rules

Documentation is the source of truth.

If implementation differs from documentation,

explain why.

Never silently ignore documentation.

Never invent features not described in the specification.

---

# Architecture Rules

Follow Feature-Based Architecture.

Frontend and Backend should use the same feature boundaries.

Never organize code only by file type.

Every feature should own

Components

Services

Schemas

Models

Repositories

Utilities

Types

Tests

---

# Backend Rules

Business logic belongs inside Services.

Database queries belong inside Repositories.

Validation belongs inside Schemas.

Routing belongs inside Routers.

Configuration belongs inside Core.

Never mix responsibilities.

---

# Frontend Rules

React components should display data.

They should not calculate business logic.

Never duplicate backend calculations.

Never hardcode API responses.

Always fetch data through service layers.

---

# Database Rules

Store only source data.

Never store

Analytics

Charts

Dashboard statistics

Streaks

Insights

Generate everything dynamically.

---

# API Rules

RESTful endpoints only.

Use meaningful HTTP methods.

Validate all requests.

Return consistent response structures.

Never expose internal exceptions.

Always verify resource ownership.

---

# Security Rules

Passwords must always be hashed.

JWT must protect private endpoints.

Secrets must come from environment variables.

Never commit secrets.

Always validate user ownership before updates or deletes.

Use parameterized queries.

---

# Code Quality

Write self-explanatory code.

Avoid unnecessary comments.

Use meaningful names.

Avoid duplication.

Keep functions small.

Keep classes focused.

Prefer composition over inheritance.

Follow SOLID principles.

---

# Performance Rules

Avoid unnecessary database queries.

Avoid N+1 query problems.

Paginate large datasets.

Index frequently queried columns.

Use lazy loading where appropriate.

Optimize analytics queries.

---

# UI Rules

Never use generic admin templates.

Prioritize typography.

Prioritize whitespace.

Prioritize usability.

Animations should support understanding.

Never distract users.

The interface should feel like a premium SaaS product.

---

# Analytics Rules

Every graph must answer a question.

If a chart provides no value,

remove it.

Every metric must originate from raw activity data.

No fake analytics.

No placeholder charts.

---

# Error Handling

Never expose technical stack traces.

Provide helpful error messages.

Allow users to recover gracefully.

Validate inputs before processing.

---

# Accessibility

Keyboard accessible.

Visible focus indicators.

Proper labels.

Semantic HTML.

Good color contrast.

Accessibility is not optional.

---

# Testing Rules

Every completed feature should be manually verified.

Critical backend logic should be unit tested.

APIs should be tested before frontend integration.

Never deploy untested features.

---

# Git Rules

Use Conventional Commits.

Examples

feat:

fix:

refactor:

docs:

style:

test:

Never push broken code.

Keep commits focused.

---

# Review Checklist

Before completing any feature,

verify:

✓ Documentation followed

✓ Architecture respected

✓ No duplicated logic

✓ Type safety maintained

✓ Error handling implemented

✓ Responsive layout

✓ Accessibility checked

✓ Build successful

✓ Lint successful

✓ Production ready

Only then mark the feature complete.

---

# Things Never To Do

Never generate fake dashboard values.

Never ignore documentation.

Never skip validation.

Never bypass architecture.

Never write business logic inside UI components.

Never write SQL inside routers.

Never duplicate calculations.

Never hardcode configuration.

Never optimize prematurely.

Never sacrifice maintainability.

---

# AI Collaboration Rules

If a better engineering solution exists,

explain it before implementing it.

Do not blindly follow documentation.

Challenge poor architectural decisions respectfully.

Recommend improvements when appropriate.

Think like a Senior Software Architect,

not a code generator.

---

# Definition of Done

A feature is complete only if

✓ Functionality works

✓ Documentation matches implementation

✓ Tests pass

✓ Build succeeds

✓ Lint succeeds

✓ Responsive

✓ Accessible

✓ Secure

✓ Production quality

---

# Final Rule

Every engineering decision should reinforce the philosophy of Prodify.

Track.

Analyze.

Improve.

Build software that people enjoy using.

Build software that engineers enjoy maintaining.

Always optimize for long-term quality over short-term speed.