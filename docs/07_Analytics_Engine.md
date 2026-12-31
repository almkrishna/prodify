# Prodify

# Analytics Engine

Version 1.0

---

# Purpose

The Analytics Engine is the core intelligence layer of Prodify.

Its responsibility is to transform raw activity records into meaningful insights, visualizations, and productivity statistics.

The Analytics Engine never stores calculated values.

Every metric is generated dynamically from the database.

---

# Core Philosophy

Data

↓

Aggregation

↓

Statistics

↓

Visualization

↓

Insights

The backend performs all calculations.

The frontend only renders the results.

---

# Analytics Pipeline

User Logs Activity

↓

Activity Stored

↓

Backend Aggregates Data

↓

Analytics Engine Generates Metrics

↓

REST API Returns Results

↓

Frontend Displays Charts

---

# Data Source

The Analytics Engine reads data only from

activities

coding_details

goals

No other tables are required.

---

# Dashboard Metrics

The Dashboard should display

Today's Study Hours

Today's Coding Hours

Today's Total Learning Hours

Current Streak

Longest Streak

Average Daily Learning Time

Average Coding Hours

Average Study Hours

Total Activities

Total Study Sessions

Total Coding Sessions

Total Problems Solved

Average Focus Rating

Average Difficulty

Goal Completion %

Recent Activity

---

# Study Analytics

Purpose

Understand study consistency.

Metrics

Daily Hours

Weekly Hours

Monthly Hours

Average Session Duration

Study Frequency

Most Studied Subject

Most Studied Topic

Focus Rating Trend

Difficulty Trend

---

# Coding Analytics

Purpose

Understand coding progress.

Metrics

Coding Hours

Problems Solved

Average Coding Session

Programming Language Usage

Platform Usage

Project Time

Problems Per Week

---

# Productivity Analytics

Purpose

Measure overall consistency.

Metrics

Learning Hours

Sessions Per Day

Learning Days

Consistency %

Average Daily Activity

Weekly Comparison

Monthly Comparison

Yearly Comparison

---

# Goal Analytics

Purpose

Track learning goals.

Metrics

Goal Completion %

Target Hours Remaining

Problems Remaining

Completed Goals

Active Goals

Overdue Goals

---

# Trend Analysis

Generate

Daily Trend

Weekly Trend

Monthly Trend

Yearly Trend

Every trend compares current performance with previous periods.

Example

Current Week

↓

18 Hours

Previous Week

↓

14 Hours

Improvement

↓

+28%

---

# Streak Engine

Current Streak

Count consecutive days with at least one logged activity.

Longest Streak

Maximum consecutive days.

Broken Streak

Occurs when one full day passes without activity.

---

# Time Distribution

Generate

Morning Learning

Afternoon Learning

Evening Learning

Night Learning

This helps users understand when they learn best.

---

# Subject Analytics

Calculate

Most Studied Subject

Least Studied Subject

Hours Per Subject

Sessions Per Subject

Monthly Subject Distribution

---

# Programming Language Analytics

Calculate

Most Used Language

Hours Per Language

Problems Per Language

Projects Per Language

---

# Heatmap

GitHub Style

One square represents one day.

Color intensity

Based on

Total Learning Minutes

Not session count.

Levels

0

No Activity

1

Light

2

Medium

3

Heavy

4

Very Heavy

---

# Chart Specifications

## Study Hours

Type

Smooth Line Chart

XAxis

Date

YAxis

Hours

Tooltip

Hours

Subject Breakdown

Animation

Enabled

---

## Coding Performance

Combined Chart

Bars

Problems Solved

Line

Coding Hours

---

## Learning vs Coding

Dual Line

Study Hours

Coding Hours

---

## Monthly Productivity

Vertical Bar Chart

Hours

Month

---

## Subject Distribution

Pie Chart

Based on

Study Hours

---

## Programming Language Distribution

Pie Chart

Based on

Coding Hours

---

## Goal Progress

Progress Rings

Completion %

---

# Supported Filters

Today

Yesterday

Last 7 Days

Last 30 Days

Last 90 Days

This Month

Last Month

This Year

All Time

Custom Date Range

Changing filters always requests fresh backend data.

---

# SQL Aggregation Rules

Daily Hours

GROUP BY activity_date

Weekly Hours

GROUP BY WEEK(activity_date)

Monthly Hours

GROUP BY MONTH(activity_date)

Subject Distribution

GROUP BY subject

Language Distribution

GROUP BY language

Platform Distribution

GROUP BY platform

---

# Insight Engine

No AI required.

Generate rule-based insights.

Examples

Study hours increased by 12%.

Coding hours decreased by 6%.

Most productive weekday is Tuesday.

Average study session is 1 hour 45 minutes.

Current streak is 18 days.

Longest streak is 43 days.

You spent 42% of your study time learning SQL.

---

# Dashboard Refresh Strategy

Whenever

Activity Created

↓

Refresh Dashboard

Refresh Analytics

Refresh Goals

Whenever

Activity Updated

↓

Refresh Dashboard

Refresh Analytics

Refresh Goals

Whenever

Activity Deleted

↓

Refresh Dashboard

Refresh Analytics

Refresh Goals

No manual refresh required.

---

# Performance Strategy

Dashboard

Fast Queries

Analytics

Heavy Queries

Caching

Future Version

Dashboard loads first.

Charts load asynchronously.

---

# Future Analytics

Version 2

Predictive Analytics

Learning Forecast

Goal Prediction

Learning Habit Detection

GitHub Integration

LeetCode Integration

Calendar Correlation

These features are intentionally excluded from Version 1.

---

# Success Criteria

The Analytics Engine succeeds when users can answer

Am I improving?

Where am I spending my time?

Am I consistent?

What should I improve next?

without performing any manual calculations.

Every graph, every statistic, and every insight must contribute to answering these questions.

---

# Final Philosophy

Analytics should never exist for decoration.

Every visualization must help users make better learning decisions.

If a chart does not help users understand their progress, it should not exist.

Prodify transforms raw learning logs into meaningful stories about personal growth.

Track.

Analyze.

Improve.