# Prodify

# UI / UX Guidelines

Version 1.0

---

# Purpose

This document defines the complete user experience, interaction design, visual language, layout principles, and usability guidelines for Prodify.

Every screen should feel clean, modern, and purposeful.

The interface should resemble a premium SaaS application rather than an admin dashboard.

---

# Design Philosophy

Prodify should feel like

• Linear

• Vercel

• GitHub

• Notion

• Stripe Dashboard

Not

❌ Bootstrap Admin Templates

❌ AdminLTE

❌ Generic CRUD Dashboards

---

# Core Design Principles

## 1.

Content First

The application exists to help users log activities.

The UI should never distract from that goal.

---

## 2.

Minimal Interfaces

Every screen should have one clear purpose.

Avoid unnecessary buttons.

Avoid clutter.

---

## 3.

Whitespace is a Feature

Large spacing.

Large typography.

Minimal borders.

Cards should breathe.

---

## 4.

Data Before Decoration

Charts should receive the most visual attention.

Numbers should support charts.

Animations should support understanding.

---

## 5.

Every Click Has Purpose

Reduce unnecessary navigation.

Never force users through multiple pages to log one activity.

---

# Navigation

Sidebar

Dashboard

Activities

Analytics

Goals

Settings

Dashboard is Overview.

Activities is the heart of the application.

Analytics is reflection.

Goals is planning.

Settings is personalization.

---

# Dashboard

Purpose

Motivate users.

Not overwhelm them.

Layout

Greeting

↓

Quick Summary

↓

Study Trend

↓

Coding Trend

↓

Recent Activities

↓

Goals

↓

Heatmap

---

Greeting Example

Good Evening,

Lakshmi 👋

Welcome back.

You're currently on a 14-day streak.

Let's continue building momentum.

---

# Activities Page

This is the primary page.

The user spends most of their time here.

Layout

Header

↓

Quick Add Buttons

↓

Today's Timeline

↓

Summary

↓

Recent Activities

---

# Quick Actions

+ Study

+ Coding

Large floating action buttons.

Accessible from anywhere.

---

# Timeline Design

Activities appear chronologically.

Each activity card shows

Icon

Time

Duration

Subject

Topic

Notes Preview

Actions

Edit

Delete

---

Example

09:00 AM

📚 Study

Python

Window Functions

2 Hours

★★★★★

---

11:30 AM

💻 Coding

LeetCode

3 Problems

1.5 Hours

★★★★☆

---

Timeline should feel like a daily journal.

---

# Forms

Use drawers or modal dialogs.

Never navigate to separate pages.

Fields should be grouped logically.

Required fields clearly indicated.

Duration automatically calculated.

Live validation.

Autosave drafts if possible.

---

# Dashboard Cards

Avoid large collections of identical cards.

Instead,

use only meaningful summary cards.

Example

Study Hours

6.5 Hours

↑12% compared to yesterday

Small sparkline underneath.

---

# Charts

Charts are the visual focus.

Requirements

Rounded lines

Smooth animations

Professional tooltips

Consistent colors

Interactive legends

Hover effects

No 3D charts.

No pie chart explosion animations.

---

# Chart Layout

Charts should occupy approximately 60% of the dashboard.

Statistics should support charts.

Not replace them.

---

# Colors

Background

#09090B

Surface

#111113

Border

Subtle only

Primary Accent

Indigo / Violet

Success

Green

Warning

Amber

Error

Red

Avoid rainbow dashboards.

One primary accent.

---

# Typography

Headings

Bold

Large

Body

Readable

Consistent spacing.

Numbers

Extra emphasis.

Statistics should be visually dominant.

---

# Icons

Lucide Icons.

Simple.

Outline style.

Consistent sizing.

---

# Animations

Use Framer Motion.

Animations should communicate state changes.

Examples

Cards fade in.

Charts animate.

Counters count upwards.

Buttons slightly scale.

Avoid excessive motion.

---

# Empty States

Never show blank pages.

Instead

Illustration

Friendly message

Primary CTA

Example

You haven't logged anything today.

Start your first study session.

[ Log Study ]

---

# Loading States

Skeleton placeholders.

Never flashing content.

Smooth transitions.

---

# Mobile Experience

Responsive.

Sidebar collapses.

Bottom spacing for thumb reach.

Forms remain usable.

Desktop remains the primary design target.

---

# Accessibility

Keyboard navigation.

Proper labels.

ARIA support.

Focus indicators.

Sufficient contrast.

---

# UX Rules

The user should always know

Where they are.

What they can do next.

What changed.

How to undo mistakes.

---

# Error Handling

Never expose technical errors.

Explain problems simply.

Allow recovery.

Example

Unable to save your activity.

Please check your internet connection.

Retry.

---

# Success Feedback

Whenever users save an activity

Display

✓ Activity Saved

Update dashboard immediately.

Highlight streak improvements.

Celebrate consistency subtly.

Never interrupt workflow.

---

# Design Rules

Never copy admin templates.

Never overload dashboards.

Never display fake analytics.

Never make charts secondary.

Never hide important actions.

Always prioritize clarity.

Always prioritize speed.

Always prioritize consistency.

---

# Final UX Philosophy

When users open Prodify

they should feel

organized

motivated

focused

rewarded

without being distracted.

The interface should disappear.

Only progress should remain.

Every design decision must reinforce

Track.

Analyze.

Improve.