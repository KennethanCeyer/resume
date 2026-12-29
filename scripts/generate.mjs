import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(rootDir, "data");
const docsDir = path.join(rootDir, "docs");

function stripMarkup(text) {
  if (!text) return "";
  return String(text)
    .replace(/\[b\](.*?)\[\/b\]/g, "$1")
    .replace(/\[link\](.*?)\[\/link\]/g, "$1");
}

function formatMarkdownInline(text) {
  if (!text) return "";
  return String(text)
    .replace(/\[b\](.*?)\[\/b\]/g, "**$1**")
    .replace(/\[link\](.*?)\[\/link\]/g, "<$1>");
}

function buildJsonResume(resume, lang) {
  const contact = resume.contact;
  const sections = resume.sections;
  const safeLang = lang === "ko" ? "ko" : "en";

  const profiles = [
    { network: "GitHub", username: "kennethanceyer", url: contact.github },
    { network: "LinkedIn", username: "sungmin-han", url: contact.linkedin },
    { network: "X", username: "smilehsm", url: contact.x },
    { network: "YouTube", username: "sungmin-han", url: contact.youtube },
    { network: "Blog", username: "sungmin.me", url: contact.blog },
  ];

  const work = (sections.career.history || []).map((exp) => ({
    name: exp.company,
    position: exp.role,
    summary: exp.impact ? stripMarkup(exp.impact) : "",
    period: exp.period,
    highlights: (exp.tasks || []).map((task) => stripMarkup(task)),
  }));

  const skills = (sections.techStack.stacks || []).map((s) => ({
    name: s.category,
    keywords: String(s.skills || "")
      .split(",")
      .map((k) => k.replace(/^and\s+/i, "").trim())
      .filter(Boolean),
  }));

  const education = (sections.education.degrees || []).map((d) => ({
    institution: d.institution,
    area: d.major,
    studyType: d.level,
  }));

  const certificates = (sections.certifications.certs || []).map((c) => ({
    name: c.name,
    issuer: c.issuer,
    date: c.date,
  }));

  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: resume.name,
      label: `${contact.role3} / ${contact.role4}`,
      email: contact.email,
      url: contact.website,
      summary: `${contact.role1} | ${contact.role2}`,
      location: {
        address: contact.location,
      },
      profiles,
    },
    work,
    skills,
    education,
    certificates,
    meta: {
      canonical: `https://www.sungmin.me/${safeLang}/resume`,
      language: safeLang,
      version: "v1.0.0",
    },
  };
}

function buildMarkdownDocument(resume, lang, { forDocs = false } = {}) {
  const isKo = lang === "ko";
  const contact = resume.contact;
  const sections = resume.sections;
  const prefix = forDocs ? "../" : "./";
  const lines = [];

  lines.push(`<h1 align="center">${resume.name}</h1>`);
  lines.push("");
  lines.push(`<p align="center">${contact.role3} | ${contact.role4}</p>`);
  lines.push(`<p align="center">${contact.role1}<br />${contact.role2}</p>`);
  lines.push("");
  lines.push('<p align="center">');
  lines.push(
    `  <a href="https://www.sungmin.me/${lang}/resume"><img src="https://img.shields.io/badge/web-sungmin.me-555555?style=flat&labelColor=222222" alt="Web Resume" /></a>`
  );
  lines.push(
    `  <a href="${prefix}resume_sungmin_han.pdf"><img src="https://img.shields.io/badge/format-PDF-555555?style=flat&labelColor=222222" alt="PDF Resume" /></a>`
  );
  lines.push(
    `  <a href="${prefix}resume.${lang}.json"><img src="https://img.shields.io/badge/format-JSON%20Resume-555555?style=flat&labelColor=222222" alt="JSON Resume" /></a>`
  );
  if (isKo) {
    lines.push(
      `  <a href="${prefix}README.md"><img src="https://img.shields.io/badge/language-English-555555?style=flat&labelColor=222222" alt="English Resume" /></a>`
    );
  } else {
    lines.push(
      `  <a href="${prefix}README.ko.md"><img src="https://img.shields.io/badge/language-Korean-555555?style=flat&labelColor=222222" alt="Korean Resume" /></a>`
    );
  }
  lines.push("</p>");
  lines.push("");

  lines.push(isKo ? "## 연락처" : "## Contact");
  lines.push("");
  lines.push(`- ${contact.emailTitle}: [${contact.email}](mailto:${contact.email})`);
  lines.push(`- ${contact.websiteTitle}: ${contact.website}`);
  lines.push(`- ${contact.blogTitle}: ${contact.blog}`);
  lines.push(`- ${contact.githubTitle}: ${contact.github}`);
  lines.push(`- ${contact.linkedinTitle}: ${contact.linkedin}`);
  lines.push(`- ${isKo ? "위치" : "Location"}: ${contact.location}`);
  lines.push("");

  lines.push(`## ${sections.career.title}`);
  lines.push("");
  for (const exp of sections.career.history || []) {
    lines.push(`### ${exp.company} | ${exp.role}`);
    lines.push(`_${exp.period}_`);
    lines.push("");
    for (const task of exp.tasks || []) {
      lines.push(`- ${formatMarkdownInline(task)}`);
    }
    if (exp.impact) {
      lines.push(
        `- **${isKo ? "성과" : "Impact"}:** ${formatMarkdownInline(exp.impact)}`
      );
    }
    if ((exp.tasks || []).length > 0 || exp.impact) {
      lines.push("");
    }
  }

  lines.push(`## ${sections.techStack.title}`);
  lines.push("");
  for (const stack of sections.techStack.stacks || []) {
    lines.push(`- **${stack.category}:** ${stack.skills}`);
  }
  lines.push("");

  lines.push(`## ${sections.education.title}`);
  lines.push("");
  for (const degree of sections.education.degrees || []) {
    lines.push(`- **${degree.institution}** (${degree.level}), ${degree.major}`);
  }
  lines.push("");

  lines.push(`## ${sections.certifications.title}`);
  lines.push("");
  for (const cert of sections.certifications.certs || []) {
    lines.push(`- **${cert.name}** (${cert.issuer}), ${cert.date}`);
  }
  lines.push("");

  if (!forDocs) {
    lines.push(isKo ? "## 데이터 구조 및 동기화" : "## Source and Sync");
    lines.push("");
    if (isKo) {
      lines.push(
        "이 저장소는 [sungmin.me](https://www.sungmin.me/ko/resume)의 이력서 원본 데이터 저장소입니다. `data/resume_en.json`과 `data/resume_ko.json`을 수정한 뒤 아래 명령으로 Markdown 문서와 JSON Resume 산출물을 다시 생성할 수 있습니다."
      );
    } else {
      lines.push(
        "This repository is the canonical resume data source consumed by [sungmin.me](https://www.sungmin.me/en/resume). Edit `data/resume_en.json` or `data/resume_ko.json` and regenerate the Markdown and JSON Resume files with Node.js."
      );
    }
    lines.push("");
    lines.push("```bash");
    lines.push("node scripts/generate.mjs");
    lines.push("```");
    lines.push("");
  }

  return lines.join("\n");
}

function main() {
  const en = JSON.parse(fs.readFileSync(path.join(dataDir, "resume_en.json"), "utf8"));
  const ko = JSON.parse(fs.readFileSync(path.join(dataDir, "resume_ko.json"), "utf8"));

  fs.writeFileSync(path.join(rootDir, "README.md"), buildMarkdownDocument(en, "en"), "utf8");
  fs.writeFileSync(path.join(rootDir, "README.ko.md"), buildMarkdownDocument(ko, "ko"), "utf8");
  fs.writeFileSync(
    path.join(docsDir, "README.md"),
    buildMarkdownDocument(en, "en", { forDocs: true }),
    "utf8"
  );
  fs.writeFileSync(
    path.join(rootDir, "resume.en.json"),
    JSON.stringify(buildJsonResume(en, "en"), null, 2) + "\n",
    "utf8"
  );
  fs.writeFileSync(
    path.join(rootDir, "resume.ko.json"),
    JSON.stringify(buildJsonResume(ko, "ko"), null, 2) + "\n",
    "utf8"
  );

  console.log("[resume] generated README.md, README.ko.md, docs/README.md, resume.en.json, resume.ko.json");
}

main();
