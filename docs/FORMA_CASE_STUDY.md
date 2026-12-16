# Forma case study: copy for Admin → Project Case Studies

Each heading below matches a field in the case study editor. Paste the text under a heading into the field with the same name. The site shows fields as plain text and keeps line breaks, so the copy has no bold or other formatting. Every claim comes from the Forma README. Confirm the Role field and add screenshots before publishing.

## Slug
forma

## Title
Forma

## Category
AI Agent Development

## Summary
An AI study workspace that turns textbooks into organized, source-grounded learning conversations, with page-cited tutoring, generated practice quizzes, live web research, and a bounded multi-step agent for research and study materials.

## Business problem
Studying from long textbooks with a general-purpose chatbot breaks down quickly. Conversations mix topics, answers drift away from the source, there is no record of what has been understood, and nothing turns reading into practice. Learners need a workspace where each chapter has its own conversation, every explanation can be checked against the exact page it came from, and revision focuses on what they got wrong.

## Role
<!-- Confirm or adjust this wording before publishing. -->
Product design and full-stack engineering: defining the study experience, designing the retrieval and citation approach, and building the application, agent loop, and deployment.

## Requirements
- Organize each uploaded textbook into a General discussion plus named chapter or topic conversations, each limited to a PDF page range.
- Ground tutor answers in retrieved pages, link each citation to the exact PDF position, and clearly mark answers that lack a valid page citation.
- Keep learning continuous across sessions and devices: editable recaps, open questions, and resume position.
- Generate practice questions from the selected page range, score them deterministically, and keep a book-wide queue of missed questions.
- Support quick chat and agent tasks with file, image, and spreadsheet attachments and optional live web access.
- Keep each account's data separate, with uploads stored privately.

## Architecture
- Next.js (React, TypeScript) application deployed on Vercel.
- Postgres for conversations, book metadata and page text, task progress, and artifact metadata.
- Private Vercel Blob storage for originals and generated files. Browsers upload directly through short-lived, server-authorized upload tokens, and the server verifies each upload before it reaches the model.
- Vercel Workflow runs resumable book indexing (40-page batches) and agent tasks independently of the browser.
- OpenAI Responses API with selectable models, file and image inputs, function calling, and web search.
- Email and password accounts and a time-limited guest trial, using signed HttpOnly session cookies.

## Stack
Next.js, React, TypeScript, Postgres, Vercel Blob, Vercel Workflow, OpenAI API

## Implementation
Each book has its own workspace, and each topic conversation is restricted to a page range enforced by the retrieval and page-reading tools. The tutor gets a bounded window of recent messages plus the learner's saved notes. It replaces citations to pages that weren't actually retrieved, and labels answers without a valid citation as unverified. Practice quizzes sample source passages from the topic's range, keep the answers hidden until a choice is submitted, and record first mistakes in a revision queue.

Agent tasks run a bounded plan → tool → result loop: up to 20 model turns, 40 tool actions, a 10-minute deadline, and up to three specialist calls (researcher, analyst, reviewer). Web access reads public pages with redirect, size, and timeout limits and blocks private networks, and every answer shows which sources were actually used.

## Challenges
Trustworthy citations: the model can cite pages it never read. Forma checks every citation against the pages actually retrieved, so source identity is verified. It is explicit that this doesn't prove every claim is semantically correct.

Long books and context limits: books of up to 2,000 pages are indexed in resumable batches. The full history is saved, but the tutor gets a bounded recent window plus saved notes, so long study sessions stay coherent without unlimited context.

Cost and safety controls for agents: paid model operations such as recaps and quizzes run only when the learner asks. Agent runs are capped by turns, actions, time, and file limits. Cancellation stops further actions.

Safe web reading: redirects and DNS answers are validated, and connections are pinned to public addresses to prevent access to private networks.

## Product features
Paste into "Product features, one per line". Keep each line under 300 characters.

Book workspaces with a General discussion and named chapter or topic conversations
Page-range limits for each topic conversation
Tutor answers with citations that open the exact PDF page
Editable recaps, open questions, and an "understood" marker
Practice quizzes generated from the topic's pages, with a book-wide mistakes queue
Resume where you left off from any signed-in browser
Quick chat with document, spreadsheet, image, and screenshot attachments
Live web search and page reading with source links
Agent tasks with researcher, analyst, and reviewer specialists
Selectable OpenAI models
Guest trial and email and password accounts

## Outcomes
Forma is live and deployed at forma-ai-agent.vercel.app. It has automated tests for file validation, PDF extraction, retrieval and citation identity, persistence, authentication, model validation, and the multi-turn agent loop, using mocked model responses. A small learner pilot is planned to measure return visits, source accuracy, and usability. Learning outcomes and adoption aren't claimed yet.

## Related services
ai-solutions
software-engineering
technical-product-management

## Images to add
1. A book workspace showing a topic conversation with page citations and the PDF side reader open.
2. Practice & review: a generated quiz and the "Mistakes across this book" queue.
3. An agent task showing its plan and the sources it used.
