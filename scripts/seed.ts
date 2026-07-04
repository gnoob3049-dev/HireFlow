import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";

async function main() {
  console.log("🌱 Seeding HireFlow database...");

  // Create a demo company (Free plan)
  const companyFree = await db.company.upsert({
    where: { email: "acme@example.com" },
    update: {},
    create: {
      name: "Acme Corp",
      email: "acme@example.com",
      password: "$2a$10$demo",
      industry: "Technology",
      size: "51-200",
      website: "https://acme.example.com",
      isPro: false,
    },
  });
  await db.company.update({
    where: { id: companyFree.id },
    data: { password: await hashPassword("password123") },
  });

  // Create a demo company (Pro plan)
  const companyPro = await db.company.upsert({
    where: { email: "techcorp@example.com" },
    update: {},
    create: {
      name: "TechCorp Inc",
      email: "techcorp@example.com",
      password: "$2a$10$demo",
      industry: "Software",
      size: "201-500",
      website: "https://techcorp.example.com",
      isPro: true,
      stripeCustomerId: "cus_demo_techcorp",
      stripeSubscriptionId: "sub_demo_techcorp",
    },
  });
  await db.company.update({
    where: { id: companyPro.id },
    data: { password: await hashPassword("password123") },
  });

  // Create demo candidates
  const candidates = [
    {
      name: "Alice Johnson",
      email: "alice@example.com",
      bio: "Full-stack developer with 6 years of experience building scalable web applications.",
      skills: ["JavaScript", "TypeScript", "React", "Node.js", "PostgreSQL", "AWS"],
      experience: [
        { company: "Stripe", title: "Senior Software Engineer", years: 3 },
        { company: "Airbnb", title: "Software Engineer", years: 3 },
      ],
      education: [{ degree: "B.S. Computer Science", institution: "UC Berkeley" }],
      location: "San Francisco, CA",
    },
    {
      name: "Bob Chen",
      email: "bob@example.com",
      bio: "Backend engineer specializing in distributed systems and microservices.",
      skills: ["Go", "Python", "Kubernetes", "Docker", "PostgreSQL", "Redis"],
      experience: [
        { company: "Uber", title: "Backend Engineer", years: 4 },
        { company: "Lyft", title: "Software Engineer", years: 2 },
      ],
      education: [{ degree: "M.S. Computer Science", institution: "Stanford" }],
      location: "Remote",
    },
    {
      name: "Carol Davis",
      email: "carol@example.com",
      bio: "Frontend engineer passionate about design systems and accessibility.",
      skills: ["React", "TypeScript", "CSS", "Figma", "Next.js", "Tailwind"],
      experience: [
        { company: "Figma", title: "Frontend Engineer", years: 3 },
        { company: "Notion", title: "UI Engineer", years: 2 },
      ],
      education: [{ degree: "B.A. Design", institution: "Parsons" }],
      location: "New York, NY",
    },
  ];

  for (const c of candidates) {
    const existing = await db.candidate.findUnique({ where: { email: c.email } });
    if (existing) continue;
    await db.candidate.create({
      data: {
        name: c.name,
        email: c.email,
        bio: c.bio,
        password: await hashPassword("password123"),
        skills: JSON.stringify(c.skills),
        experience: JSON.stringify(c.experience),
        education: JSON.stringify(c.education),
        location: c.location,
        portfolioUrl: "https://github.com/" + c.email.split("@")[0],
      },
    });
  }

  // Create demo jobs for TechCorp
  const jobs = [
    {
      title: "Senior Full-Stack Engineer",
      description:
        "We're looking for a senior full-stack engineer to build the next generation of our platform. You'll work with React, Node.js, and PostgreSQL to ship features end-to-end. You should have deep experience with TypeScript, system design, and mentoring junior engineers. We offer competitive comp, equity, and a remote-friendly culture.",
      location: "San Francisco, CA",
      isRemote: true,
      salaryMin: 160000,
      salaryMax: 220000,
      skills: ["JavaScript", "TypeScript", "React", "Node.js", "PostgreSQL"],
      type: "Full-time",
    },
    {
      title: "Backend Engineer (Distributed Systems)",
      description:
        "Join our infrastructure team to build scalable backend services. You'll design and operate microservices in Go and Python, deployed on Kubernetes. Experience with high-throughput systems and observability is essential.",
      location: "Remote",
      isRemote: true,
      salaryMin: 150000,
      salaryMax: 200000,
      skills: ["Go", "Python", "Kubernetes", "Docker", "PostgreSQL"],
      type: "Full-time",
    },
    {
      title: "Frontend Engineer (Design Systems)",
      description:
        "Help us build and maintain our design system used across all products. Strong React, TypeScript, and CSS skills required. You'll collaborate closely with designers to ship accessible, beautiful components.",
      location: "New York, NY",
      isRemote: false,
      salaryMin: 130000,
      salaryMax: 180000,
      skills: ["React", "TypeScript", "CSS", "Figma"],
      type: "Full-time",
    },
  ];

  for (const j of jobs) {
    const existing = await db.job.findFirst({
      where: { companyId: companyPro.id, title: j.title },
    });
    if (existing) continue;
    await db.job.create({
      data: {
        companyId: companyPro.id,
        title: j.title,
        description: j.description,
        location: j.location,
        isRemote: j.isRemote,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        skills: JSON.stringify(j.skills),
        type: j.type,
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log("✅ Seed complete!");
  console.log("   Company (Free): acme@example.com / password123");
  console.log("   Company (Pro):  techcorp@example.com / password123");
  console.log("   Candidates:     alice/bob/carol@example.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
