// Starter offer: a cited AI assistant built on one client's own docs.
// Each client gets a separate deployment; Citewise is the public demo.
export const docsAssistantOffer = {
  eyebrow: "Docs Assistant Sprint",
  title: "A cited AI assistant on your docs, live in 3 weeks",
  description: "For SaaS and dev-tool teams whose docs or help center generate the same support questions every week. Customers and staff get answers from your own docs, every answer links to its source, and anything it can't back up goes to a person.",
  price: "$6,500",
  priceNote: "Founding price for the first 3 clients. 50% to start, 50% at launch. Model and hosting costs are billed at cost.",
  demoUrl: "https://citewise-mu.vercel.app",
  included: [
    "Your docs or help center ingested (up to about 500 pages)",
    "A cited Q&A assistant that links every answer to its source",
    "One channel: a website widget or Slack",
    "A 50-question test set with a measured pass rate",
    "Guardrails that send unsupported questions to a person",
    "An admin view of the questions it couldn't answer",
    "Handover documentation and a 45-minute training call",
  ],
  excluded: ["Extra channels", "CRM or ticketing integrations", "Single sign-on (SSO)"],
  timeline: [
    { week: "Week 1", title: "Discovery and ingest", description: "We agree the questions that matter, connect your docs, and build the test set." },
    { week: "Week 2", title: "Build and test", description: "I build the assistant, run the test set, and fix what it gets wrong." },
    { week: "Week 3", title: "Launch and handover", description: "It goes live on your chosen channel, and your team gets the docs and a training call." },
  ],
  ownership: "You own your content, your deployment, and the setup made for you. Your assistant runs separately from every other client's, and your data is never shared. I keep the reusable core and license it into your build.",
  care: "Optional monthly care ($750 to $1,000): re-run the test set, fix answers, and add new docs as they change.",
  cta: "Book a 20-minute call",
  ctaNote: "You'll leave with a clear yes or no on fit and a rough plan, even if we don't work together.",
};
