# Prodify

# Database Design

Version 1.0

---

# Purpose

This document defines the database architecture for Prodify.

The database must be optimized for:

- Data Integrity
- Scalability
- Analytics
- Performance
- Simplicity

The database stores only source data.

It never stores analytics, dashboard statistics, graph values, or calculated insights.

---

# Database Engine

MySQL 8+

Storage Engine

InnoDB

Character Set

utf8mb4

Collation

utf8mb4_unicode_ci

---

# Design Principles

## 1.

Store raw information only.

Analytics are generated dynamically.

---

## 2.

Normalize until practical.

Avoid duplicated information.

---

## 3.

Design for future expansion.

The schema should support additional activity types without structural changes.

---

## 4.

Keep queries simple.

Avoid unnecessary joins.

---

## 5.

Performance matters.

Frequently queried columns must be indexed.

---

# Tables

Version 1 contains only four core tables.

users

activities

coding_details

goals

---

# users

Purpose

Stores authentication and profile information.

Columns

id BIGINT AUTO_INCREMENT PRIMARY KEY

name VARCHAR(100)

email VARCHAR(255) UNIQUE

password_hash TEXT

created_at TIMESTAMP

updated_at TIMESTAMP

last_login TIMESTAMP NULL

Indexes

PRIMARY KEY(id)

UNIQUE(email)

---

# activities

Purpose

Stores every learning activity performed by a user.

Every dashboard statistic originates from this table.

Columns

id BIGINT AUTO_INCREMENT PRIMARY KEY

user_id BIGINT

activity_type ENUM

activity_name VARCHAR(255)

subject VARCHAR(100)

topic VARCHAR(255)

notes TEXT

activity_date DATE

start_time TIME

end_time TIME

duration_minutes INT

difficulty TINYINT

focus_rating TINYINT

created_at TIMESTAMP

updated_at TIMESTAMP

deleted_at TIMESTAMP NULL

---

# Supported Activity Types

Study

Coding

Reading

Project

Research

Interview

Documentation

Course

Version 1 only exposes Study and Coding in the UI.

The remaining values exist for future expansion.

---

# Why One Activities Table?

Instead of

study_sessions

coding_sessions

reading_sessions

project_sessions

Prodify stores everything in one chronological timeline.

Example

09:00

Study

↓

11:00

Coding

↓

02:00

Project

↓

05:00

Reading

This makes dashboard generation extremely simple.

---

# coding_details

Purpose

Stores coding-specific information.

Only Coding activities have one related record.

Columns

id BIGINT AUTO_INCREMENT PRIMARY KEY

activity_id BIGINT

language VARCHAR(100)

platform VARCHAR(100)

project_name VARCHAR(255)

problem_name VARCHAR(255)

problems_solved INT

repository_url TEXT

---

# goals

Purpose

Track long-term objectives.

Columns

id BIGINT AUTO_INCREMENT PRIMARY KEY

user_id BIGINT

title VARCHAR(255)

description TEXT

goal_type ENUM

target_value INT

progress_value INT

deadline DATE

status ENUM

created_at TIMESTAMP

updated_at TIMESTAMP

Goal Types

Hours

Problems

Sessions

Status

Active

Completed

Archived

---

# Relationships

users

1 ---- N

activities

activities

1 ---- 0..1

coding_details

users

1 ---- N

goals

---

# Foreign Keys

activities.user_id

REFERENCES users(id)

ON DELETE CASCADE

coding_details.activity_id

REFERENCES activities(id)

ON DELETE CASCADE

goals.user_id

REFERENCES users(id)

ON DELETE CASCADE

---

# Constraints

difficulty

1–5

focus_rating

1–5

duration_minutes

Greater than zero

email

Unique

end_time

Must be greater than start_time

---

# Soft Delete

Activities should never be permanently deleted.

Use

deleted_at

This preserves historical analytics.

---

# Index Strategy

activities

INDEX(user_id)

INDEX(activity_date)

INDEX(activity_type)

INDEX(subject)

INDEX(created_at)

coding_details

INDEX(language)

INDEX(platform)

goals

INDEX(status)

INDEX(deadline)

---

# Analytics Philosophy

Never store

Daily Hours

Weekly Hours

Monthly Hours

Current Streak

Graphs

Dashboard Cards

Pie Chart Values

Heatmap Values

Everything must be generated dynamically.

---

# Example Queries

Daily Study Hours

GROUP BY activity_date

Monthly Productivity

GROUP BY MONTH(activity_date)

Language Distribution

GROUP BY language

Subject Distribution

GROUP BY subject

Current Streak

Calculated in backend.

---

# Performance Targets

Dashboard

<100ms

Analytics

<300ms

Expected dataset

100,000+ activities

Indexes should keep queries efficient.

---

# ER Diagram

users
   │
   ├──────────────┐
   │              │
activities       goals
   │
coding_details

---

# Future Tables (Not Version 1)

habits

notifications

attachments

calendar_events

github_sync

leetcode_sync

reports

These are intentionally excluded from Version 1.

---

# Database Rules

Never duplicate analytics.

Never denormalize without evidence.

Never store graph data.

Everything displayed in the application must be reproducible from activities and coding_details.

---

# Final Philosophy

The database stores facts.

The backend generates meaning.

The frontend visualizes meaning.

This separation keeps Prodify scalable, maintainable, and production-ready.