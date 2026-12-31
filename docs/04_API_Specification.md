# Prodify

# API Specification

Version 1.0

---

# Purpose

This document defines every REST API exposed by the Prodify backend.

The APIs follow REST principles.

Every endpoint should:

- Be predictable
- Return consistent JSON
- Use proper HTTP methods
- Return meaningful status codes
- Validate all inputs
- Never expose internal errors

Base URL

/api/v1

---

# Authentication

## Register

POST

/auth/register

Purpose

Create a new account.

Request

{
  "name":"Lakshmi Mohan Krishna",
  "email":"example@email.com",
  "password":"********"
}

Response

201 Created

{
  "message":"Account created successfully."
}

---

## Login

POST

/auth/login

Request

{
  "email":"example@email.com",
  "password":"********"
}

Response

200

{
  "access_token":"JWT_TOKEN",
  "token_type":"Bearer",
  "user":{
      "id":1,
      "name":"Lakshmi"
  }
}

---

## Logout

POST

/auth/logout

Invalidate current session (future implementation if refresh tokens are added).

---

## Get Current User

GET

/auth/me

Response

{
   "id":1,
   "name":"Lakshmi",
   "email":"..."
}

---

# Dashboard

Purpose

Load all dashboard data using ONE request.

GET

/dashboard

Response

{
  "today": {
    "study_hours": 4.5,
    "coding_hours": 2.0,
    "problems_solved": 5
  },
  "streak": {
    "current": 14,
    "longest": 28
  },
  "goal_progress": {
    "completed": 65
  },
  "recent_activities": [],
  "mini_chart": []
}

Reason

Avoid making 8-10 separate API requests.

---

# Activities

## Create Activity

POST

/activities

Purpose

Save a learning activity.

Request

{
  "activity_type":"Study",
  "activity_name":"SQL Practice",
  "subject":"SQL",
  "topic":"Window Functions",
  "activity_date":"2026-07-06",
  "start_time":"09:00",
  "end_time":"11:00",
  "difficulty":4,
  "focus_rating":5,
  "notes":"Practiced ranking functions."
}

Backend automatically calculates

Duration

Response

201 Created

{
   "message":"Activity saved successfully."
}

---

## Get Activities

GET

/activities

Supports

Pagination

Filtering

Sorting

Query Parameters

?page=1

?limit=20

?type=Study

?subject=Python

?date=2026-07-06

---

## Update Activity

PUT

/activities/{id}

Update existing activity.

---

## Delete Activity

DELETE

/activities/{id}

Soft delete only.

---

# Coding Details

## Add Coding Details

POST

/activities/{activity_id}/coding

Purpose

Attach coding-specific information to an activity.

Request

{
  "language":"Python",
  "platform":"LeetCode",
  "project_name":"None",
  "problem_name":"Two Sum",
  "problems_solved":1,
  "repository_url":""
}

---

## Update Coding Details

PUT

/activities/{activity_id}/coding

---

## Delete Coding Details

DELETE

/activities/{activity_id}/coding

---

# Goals

## Create Goal

POST

/goals

Request

{
 "title":"Master SQL",
 "goal_type":"Hours",
 "target_value":100,
 "deadline":"2026-10-01"
}

---

## Get Goals

GET

/goals

---

## Update Goal

PUT

/goals/{id}

---

## Delete Goal

DELETE

/goals/{id}

Soft delete.

---

# Analytics

Purpose

Return dynamic analytics only.

Never read stored graph values.

---

## Dashboard Analytics

GET

/analytics/dashboard

Returns

Current streak

Today's summary

Goal progress

Recent activities

---

## Study Analytics

GET

/analytics/study

Query

range=7d

Supported

7d

30d

90d

year

all

Response

{
 "labels":[],
 "values":[]
}

---

## Coding Analytics

GET

/analytics/coding

Returns

Coding hours

Problems solved

Combined chart data

---

## Study vs Coding

GET

/analytics/comparison

Returns

Dual line graph data.

---

## Subject Distribution

GET

/analytics/subjects

Returns

Pie chart data.

---

## Language Distribution

GET

/analytics/languages

Returns

Pie chart data.

---

## Heatmap

GET

/analytics/heatmap

Returns

GitHub-style contribution heatmap.

---

# Search

GET

/search

Supports

Activities

Subjects

Languages

Projects

Problems

Date

---

# Reports

Version 1

CSV Export

GET

/reports/csv

Future

PDF

Excel

---

# Response Format

Success

{
   "success":true,
   "data":{}
}

Failure

{
   "success":false,
   "message":"Validation failed."
}

Validation Errors

{
  "success":false,
  "errors":{
      "subject":"Required field."
  }
}

---

# HTTP Status Codes

200 OK

201 Created

204 No Content

400 Bad Request

401 Unauthorized

403 Forbidden

404 Not Found

422 Validation Error

500 Internal Server Error

---

# Security

JWT Authentication

Hash passwords

Never expose stack traces

Rate limit login

Validate ownership before every update/delete

---

# API Rules

One responsibility per endpoint.

Never mix authentication with business logic.

Never expose database schema.

Never return unnecessary fields.

Always paginate collections.

---

# Versioning

Every endpoint begins with

/api/v1

Future breaking changes

/api/v2

---

# Final Philosophy

The API should be predictable, secure, scalable, and frontend-friendly.

A frontend developer should be able to build the entire application using only this document without needing backend implementation details.