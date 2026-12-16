# ClinchDesk case study: copy for Admin → Project Case Studies

Each heading below matches a field in the case study editor. Paste the text under a heading into the field with the same name. The site shows fields as plain text and keeps line breaks, so the copy has no bold or other formatting.

Everything here was checked against the clinchDesk-main repository (backend modules, entities, AI assistant service, and release notes). Confirm the Role field before publishing. Do not add a product link until myclinchdesk.com loads: on 16 December 2026 it returned HTTP 402 (Payment Required), which usually means the hosting plan or deployment is paused.

## Title
ClinchDesk

## Slug
clinchdesk

## Category
Customer Support SaaS

## Summary
A multi-tenant customer support platform built from the ground up: ticketing, SLA monitoring, a customer portal, knowledge base, email and WhatsApp channels, Stripe billing, and an AI assistant that drafts replies and suggests ticket routing.

## Business Problem
Growing support teams often run on shared inboxes and disconnected tools. Tickets get lost, nobody can see which requests are close to breaching their response targets, customers have no self-service portal, and answers that already exist in help articles get rewritten by hand. Tools that solve this are usually priced and built for large enterprises.

ClinchDesk set out to give small and mid-sized teams one workspace for tickets, customers, knowledge, and service levels, with each company's data kept separate and plan-based features they can grow into.

## Role and Responsibilities
<!-- Confirm or adjust this wording before publishing. -->
Founder, product lead, and lead engineer through DataClinch: defined the product strategy, plans, and roadmap; designed the multi-tenant architecture and role model; and built the platform across the Next.js frontend, NestJS backend, AI assistant, billing, and deployment.

## Requirements
Keep every organization's tickets, users, and settings isolated in a shared multi-tenant platform.
Give owners, admins, managers, support agents, viewers, and external customers the right level of access.
Manage the full ticket lifecycle: priorities, assignment, internal notes, tags, and threaded conversations.
Track response and resolution targets with SLA rules, breach records, and alerts.
Let customers submit and follow tickets through a branded portal, and let teams answer from a knowledge base and canned responses.
Accept requests from email and WhatsApp, not only the web.
Help agents work faster with AI reply suggestions and routing, within plan limits and with a full audit trail.
Support self-serve subscriptions, trials, and plan-based feature access through Stripe.

## Architecture
Frontend: Next.js (App Router), React, TypeScript, Tailwind CSS, Zustand, React Hook Form with Zod, NextAuth.
Backend: NestJS with TypeORM on PostgreSQL, organized into feature modules (tickets, SLA, knowledge articles, channels, billing, AI assistant, and more).
Multi-tenancy: shared schema with organization-scoped queries, current-organization and current-user decorators, and role, permission, and feature-access guards.
Background work: Bull queues on Redis for asynchronous jobs, plus scheduled SLA alerting.
AI: Anthropic Claude (Sonnet) for reply suggestions and drafts, with an OpenAI fallback, grounded in ticket context, knowledge articles, and canned responses.
Integrations: Stripe billing, Resend email, inbound email parsing, WhatsApp channels, webhooks, API keys, and SCIM user provisioning.
Monitoring and delivery: Sentry error monitoring, Docker for local infrastructure, Vercel for the frontend.

## Implementation Approach
Each request runs in an organization context. Decorators inject the current organization and user, and guards check role, permission, and plan feature access before a module handles the request. The ticketing core covers creation, assignment, priorities, tags, internal notes, and message threads, and every change is written to an audit log.

SLA rules define response and resolution targets. A monitor records breaches and an alert service notifies the team before and when targets are missed. Customers use a branded portal to submit and follow tickets, read knowledge articles, and rate their support through satisfaction surveys. Inbound email is parsed into tickets, and WhatsApp messages arrive through tenant-specific channel configuration.

The AI assistant builds each suggestion from the ticket's history, relevant knowledge articles, and matching canned responses. It can also auto-draft replies and rank agents for routing based on their recorded skills and proficiency. Usage is rate-limited per user according to the organization's plan, agents rate suggestions to measure usefulness, and every AI call is audit-logged.

Stripe handles Free, Starter, Professional, and Enterprise plans, trials, and renewals, and entitlements and feature flags control which capabilities each organization can use. Enterprise customers can provision users with SCIM and integrate through API keys and webhooks.

## Challenges & Trade-offs
Tenant isolation in a shared database: one schema keeps operations and migrations simple, but every query must be scoped to the organization. Organization context is injected centrally through decorators and enforced by guards instead of being left to each feature.

Six roles without permission sprawl: owners, admins, managers, support agents, viewers, and customers need different access, and plans unlock different features. Role, permission, and feature-access guards are kept separate so plan changes don't require rewriting access rules.

Useful, affordable AI: suggestions are grounded in the organization's own knowledge articles, canned responses, and ticket history instead of generic answers. Per-plan rate limits control cost, agent feedback measures quality, and a second provider keeps the assistant available if one is down.

Reliable SLA tracking: response targets must be checked continuously, not only when someone opens a ticket. A dedicated monitor and alert service record breaches and notify the team independently of user activity.

## Outcomes & Results
ClinchDesk reached version 1.2.3 (March 2026), with documented releases covering redesigned onboarding emails, renewal reminders, and an admin subscriptions page. The platform supports Free, Starter, Professional, and Enterprise plans with self-serve signup, trials, and Stripe billing.

<!-- Add customer count, ticket volume, or response-time improvements here only if you can back them up. -->

## Technical Stack
Next.js, React, TypeScript, NestJS, PostgreSQL, TypeORM, Redis, Bull, Anthropic Claude, OpenAI, Stripe, Resend, Sentry, Docker, Vercel

## Technical trade-offs
Shared-schema multi-tenancy instead of a database per customer: simpler operations and migrations, in exchange for strict organization scoping on every query.

Claude as the primary AI provider with OpenAI as a fallback: better availability, in exchange for maintaining two request formats.

## Product features
Multi-tenant workspaces with isolated data per organization
Six roles from owner to external customer
Ticket priorities, assignment, tags, internal notes, and threaded messages
SLA rules with breach tracking and alerts
Branded customer portal
Knowledge base articles and canned responses
Email-to-ticket and WhatsApp channels
AI reply suggestions and auto-drafted replies
AI ticket routing based on agent skills
Customer satisfaction surveys
Audit logging
Analytics dashboards
Stripe subscriptions with Free, Starter, Professional, and Enterprise plans
SCIM user provisioning, API keys, and webhooks

## Lessons learned
<!-- Optional. Add one or two things you learned or would do differently, in your own words. -->

## Related services
Tick in the form: Technical Product Management, AI Engineering & Agentic Solutions, Software & Product Engineering, Solution Architecture & Technology Advisory.

## Images to add
1. The agent ticket view showing a conversation, internal note, and SLA status.
2. An AI reply suggestion inside a ticket.
3. The customer portal or the analytics dashboard.
