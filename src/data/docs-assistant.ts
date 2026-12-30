// Starter offer: a private, cited AI assistant built on one client's own documents.
// Each client gets a separate deployment; Citewise is the public demo.
export const docsAssistantOffer = {
  eyebrow: "Docs Assistant Sprint",
  title: "Your company's knowledge, answered in one question",
  description: "For SaaS support teams, law firms, and engineering or operations teams whose knowledge is spread across documents, SharePoint, wikis and support portals. I connect it into one private AI assistant, live in 3 weeks at a fixed price. Every answer links to its source, and anything it can't back up goes to a person.",
  price: "$6,500",
  priceNote: "Founding price for the first 3 clients. 50% to start, 50% at launch. Model and hosting costs are billed at cost.",
  demoUrl: "https://citewise-mu.vercel.app",
  included: [
    "Up to two of your sources connected, such as SharePoint, Word and PDF files, Google Drive, Confluence or a help centre (up to about 500 pages)",
    "A cited Q&A assistant that links every answer to its source",
    "One channel: a private web app, a website widget or Slack",
    "A 50-question test set with a measured pass rate",
    "Guardrails that send unsupported questions to a person",
    "An admin view of the questions it couldn't answer",
    "Handover documentation and a 45-minute training call",
  ],
  excluded: ["More than two sources", "Extra channels", "CRM or ticketing integrations", "Single sign-on (SSO)"],
  timeline: [
    { week: "Week 1", title: "Discovery and ingest", description: "We agree the questions that matter, connect the sources you approve, and build the test set." },
    { week: "Week 2", title: "Build and test", description: "I build the assistant, run the test set, and fix what it gets wrong." },
    { week: "Week 3", title: "Launch and handover", description: "It goes live on your chosen channel, and your team gets handover documentation and a training call." },
  ],
  ownership: "You own your content, your deployment, and the setup made for you. Your assistant runs in its own private setup, separate from every other client's. It only reads the sources you approve, and your documents are never used to train AI models. I keep the reusable core and license it into your build.",
  care: "Optional monthly care ($750 to $1,000): re-run the test set, fix answers, and add new documents as they change.",
  cta: "Book a 20-minute call",
  ctaNote: "You'll leave with a clear yes or no on fit and a rough plan, even if we don't work together.",
};
