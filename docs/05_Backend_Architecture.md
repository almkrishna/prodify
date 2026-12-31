# Prodify

# Backend Architecture

Version 1.0

---

# Purpose

This document defines the backend architecture for Prodify.

The backend is responsible for:

- Authentication
- Business Logic
- Validation
- Database Operations
- Analytics Generation
- Security
- REST APIs

The frontend should never perform business logic.

---

# Architecture Philosophy

Prodify follows

Feature-Based Architecture

instead of

Layer-Based Architecture.

Why?

As the project grows,

every feature remains isolated.

Authentication never mixes with Activities.

Analytics never mixes with Goals.

Every feature becomes independently maintainable.

---

# Folder Structure

backend/

app/

core/

modules/

shared/

main.py

---

# Core

Contains application-wide configuration.

Files

config.py

database.py

security.py

dependencies.py

exceptions.py

logging.py

---

# Modules

Every feature owns its own code.

Each module contains

Router

Service

Repository

Schema

Model

---

# Router Layer

Purpose

Expose REST endpoints.

Responsibilities

Request Validation

Authentication

Calling Services

Returning Responses

Never

Business Logic

SQL Queries

---

# Service Layer

Purpose

Contains all business logic.

Examples

Calculate Duration

Validate Ownership

Generate Dashboard

Generate Analytics

Calculate Streak

Everything happens here.

---

# Repository Layer

Purpose

Only communicates with MySQL.

Responsibilities

CRUD

Queries

Transactions

No business logic.

---

# Schema Layer

Pydantic Models.

Request Validation.

Response Models.

Serialization.

---

# Model Layer

SQLAlchemy Models.

Database tables only.

No business logic.

---

# Analytics Module

The most important backend module.

Contains

Dashboard Queries

Chart Queries

Heatmap Queries

Streak Calculations

Statistics

No chart values are stored.

Everything generated dynamically.

---

# Authentication

JWT

Password Hashing

Protected Routes

Ownership Validation

Future

Refresh Tokens

---

# Security

BCrypt Password Hashing

JWT

Environment Variables

CORS

Rate Limiting

Input Validation

Ownership Checks

Parameterized Queries

---

# Validation

Validate

Difficulty

Focus

Dates

Times

Ownership

Required Fields

---

# Error Handling

Global Exception Handler.

Meaningful messages.

Never expose stack traces.

---

# Logging

Application Logs

Database Errors

Authentication Errors

Validation Errors

Future

Audit Logs

---

# Transactions

Use transactions when

Creating Activity

Creating Coding Details

Updating Goal Progress

Everything succeeds

or

Everything rolls back.

---

# Dependency Injection

FastAPI Depends()

Database Sessions

Current User

Authentication

Settings

---

# Configuration

Use

.env

Never hardcode

Passwords

Secrets

Database URLs

JWT Secret

---

# Performance

Dashboard

Fast

Analytics

Optimized

Indexes

Connection Pooling

Pagination

---

# Testing

pytest

Future

Unit Tests

Integration Tests

API Tests

---

# Final Backend Philosophy

Router

↓

Service

↓

Repository

↓

Database

Never skip layers.

Never place SQL inside routers.

Never place business logic inside repositories.

Every layer has exactly one responsibility.