import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const demo = await prisma.user.create({
    data: { name: "Demo User", email: "demo@asanapro.dev", passwordHash, avatarColor: "#7B68EE", jobTitle: "Product Manager" },
  });
  const alex = await prisma.user.create({
    data: { name: "Alex Rivera", email: "alex@asanapro.dev", passwordHash, avatarColor: "#4573D2", jobTitle: "Engineer" },
  });
  const sam = await prisma.user.create({
    data: { name: "Sam Chen", email: "sam@asanapro.dev", passwordHash, avatarColor: "#E8384F", jobTitle: "Designer" },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "Acme Inc",
      members: {
        create: [
          { userId: demo.id, role: "ADMIN" },
          { userId: alex.id, role: "MEMBER" },
          { userId: sam.id, role: "MEMBER" },
        ],
      },
    },
  });

  const team = await prisma.team.create({
    data: {
      name: "Product",
      description: "Product & Engineering",
      color: "#4573D2",
      workspaceId: workspace.id,
      members: { create: [{ userId: demo.id, role: "ADMIN" }, { userId: alex.id }, { userId: sam.id }] },
    },
  });

  const priorityField = await prisma.customField.create({
    data: {
      name: "Priority Level",
      type: "SINGLE_SELECT",
      options: JSON.stringify(["Low", "Medium", "High", "Critical"]),
      workspaceId: workspace.id,
    },
  });

  const bugTag = await prisma.tag.create({ data: { name: "Bug", color: "#E8384F", workspaceId: workspace.id } });
  const featureTag = await prisma.tag.create({ data: { name: "Feature", color: "#14A454", workspaceId: workspace.id } });
  const urgentTag = await prisma.tag.create({ data: { name: "Urgent", color: "#F0B400", workspaceId: workspace.id } });

  const project = await prisma.project.create({
    data: {
      name: "Website Relaunch",
      description: "Redesign and rebuild the marketing website",
      color: "#4573D2",
      icon: "rocket",
      workspaceId: workspace.id,
      teamId: team.id,
      defaultView: "board",
      members: { create: [{ userId: demo.id, role: "ADMIN" }, { userId: alex.id }, { userId: sam.id }] },
      customFields: { create: [{ customFieldId: priorityField.id, order: 0 }] },
    },
  });

  const sections = await Promise.all([
    prisma.section.create({ data: { name: "Backlog", order: 0, projectId: project.id } }),
    prisma.section.create({ data: { name: "In Progress", order: 1, projectId: project.id } }),
    prisma.section.create({ data: { name: "Review", order: 2, projectId: project.id } }),
    prisma.section.create({ data: { name: "Done", order: 3, projectId: project.id } }),
  ]);

  const today = new Date();
  const inDays = (n: number) => new Date(today.getTime() + n * 86400000);

  const taskDefs = [
    { name: "Design new homepage hero section", section: 1, assignee: sam.id, due: inDays(2), priority: "HIGH", tags: [featureTag.id] },
    { name: "Fix mobile nav overlay z-index bug", section: 1, assignee: alex.id, due: inDays(-1), priority: "URGENT", tags: [bugTag.id, urgentTag.id] },
    { name: "Write copy for pricing page", section: 0, assignee: demo.id, due: inDays(5), priority: "MEDIUM", tags: [] },
    { name: "Set up analytics tracking", section: 0, assignee: alex.id, due: inDays(7), priority: "LOW", tags: [] },
    { name: "Review accessibility audit results", section: 2, assignee: sam.id, due: inDays(1), priority: "HIGH", tags: [] },
    { name: "Migrate blog to new CMS", section: 0, assignee: null, due: inDays(14), priority: "MEDIUM", tags: [featureTag.id] },
    { name: "QA test checkout flow", section: 2, assignee: alex.id, due: inDays(3), priority: "HIGH", tags: [bugTag.id] },
    { name: "Launch announcement email", section: 3, assignee: demo.id, due: inDays(-3), priority: "MEDIUM", tags: [], completed: true },
    { name: "Set up staging environment", section: 3, assignee: alex.id, due: inDays(-5), priority: "LOW", tags: [], completed: true },
    { name: "Kickoff meeting with stakeholders", section: 3, assignee: demo.id, due: inDays(-10), priority: "MEDIUM", tags: [], completed: true },
  ];

  const createdTasks: Record<string, any> = {};
  for (const t of taskDefs) {
    const task = await prisma.task.create({
      data: {
        name: t.name,
        projectId: project.id,
        sectionId: sections[t.section].id,
        assigneeId: t.assignee || undefined,
        dueDate: t.due,
        priority: t.priority as any,
        completed: !!t.completed,
        completedAt: t.completed ? new Date() : null,
        creatorId: demo.id,
        notes: "",
        followers: { create: [{ userId: demo.id }] },
        tags: { create: t.tags.map((tagId) => ({ tagId })) },
      },
    });
    createdTasks[t.name] = task;

    await prisma.activity.create({
      data: { type: "TASK_CREATED", actorId: demo.id, taskId: task.id, projectId: project.id, meta: "{}" },
    });
  }

  // subtasks
  const hero = createdTasks["Design new homepage hero section"];
  await prisma.task.create({
    data: { name: "Create wireframes", parentTaskId: hero.id, creatorId: demo.id, assigneeId: sam.id, completed: true, completedAt: new Date() },
  });
  await prisma.task.create({
    data: { name: "Get stakeholder sign-off", parentTaskId: hero.id, creatorId: demo.id, assigneeId: demo.id },
  });

  // a comment
  await prisma.comment.create({
    data: { body: "Let's make sure this matches the new brand guidelines.", taskId: hero.id, authorId: demo.id },
  });

  // dependency example
  const qaTask = createdTasks["QA test checkout flow"];
  const migrateTask = createdTasks["Migrate blog to new CMS"];
  await prisma.taskDependency.create({ data: { taskId: qaTask.id, dependsOnTaskId: migrateTask.id } });

  // second project (list view default)
  const project2 = await prisma.project.create({
    data: {
      name: "Q3 Marketing Plan",
      description: "Cross-channel marketing initiatives for Q3",
      color: "#14A454",
      icon: "megaphone",
      workspaceId: workspace.id,
      teamId: team.id,
      defaultView: "list",
      members: { create: [{ userId: demo.id, role: "ADMIN" }, { userId: sam.id }] },
      sections: {
        create: [{ name: "To do", order: 0 }, { name: "In progress", order: 1 }, { name: "Done", order: 2 }],
      },
    },
    include: { sections: true },
  });

  await prisma.task.create({
    data: {
      name: "Plan social media calendar",
      projectId: project2.id,
      sectionId: project2.sections[0].id,
      assigneeId: sam.id,
      dueDate: inDays(4),
      priority: "MEDIUM",
      creatorId: demo.id,
    },
  });
  await prisma.task.create({
    data: {
      name: "Draft Q3 newsletter",
      projectId: project2.id,
      sectionId: project2.sections[1].id,
      assigneeId: demo.id,
      dueDate: inDays(0),
      priority: "HIGH",
      creatorId: demo.id,
    },
  });

  // notifications for demo user
  await prisma.notification.create({
    data: { recipientId: demo.id, actorId: alex.id, type: "COMMENTED", message: "Alex commented on Fix mobile nav overlay z-index bug", link: `/tasks/${createdTasks["Fix mobile nav overlay z-index bug"].id}` },
  });
  await prisma.notification.create({
    data: { recipientId: demo.id, actorId: sam.id, type: "ASSIGNED", message: "Sam assigned you a task", read: true },
  });

  console.log("Seed complete.");
  console.log("Login with demo@asanapro.dev / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
