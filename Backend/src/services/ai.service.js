const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const config = require("../config/env")
// zod-to-json-schema removed — using native zod .toJSONSchema() instead

const ai = new GoogleGenAI({
    apiKey: config.googleGenAiApiKey
})


const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {


    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: interviewReportSchema.toJSONSchema(),
        }
    })

    return JSON.parse(response.text)


}

/**
 * Streaming variant of generateInterviewReport.
 *
 * Gemini returns the structured JSON incrementally. We forward each chunk to the
 * caller via `onChunk` so the UI can show real progress instead of a fake spinner,
 * then parse the accumulated text once the stream completes.
 *
 * @param {(text: string, accumulatedLength: number) => void} onChunk
 * @returns {Promise<object>} the parsed interview report
 */
async function generateInterviewReportStream({ resume, selfDescription, jobDescription }, onChunk) {
    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`

    const stream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: interviewReportSchema.toJSONSchema(),
        }
    })

    let accumulated = ""
    for await (const chunk of stream) {
        const text = chunk.text
        if (!text) continue
        accumulated += text
        if (onChunk) onChunk(text, accumulated.length)
    }

    if (!accumulated.trim()) {
        throw new Error("The AI returned an empty response.")
    }

    return JSON.parse(accumulated)
}



const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

function cleanLatexString(str) {
    if (typeof str !== 'string') return str;
    // Replace unescaped characters with backslash escapes
    return str
        .replace(/(?<!\\)&/g, '\\&')
        .replace(/(?<!\\)%/g, '\\%')
        .replace(/(?<!\\)_/g, '\\_')
        .replace(/(?<!\\)\$/g, '\\$')
        .replace(/(?<!\\)#/g, '\\#');
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    const resumeDataSchema = z.object({
        heading: z.object({
            name: z.string().describe("Candidate's full name"),
            phone: z.string().describe("Candidate's phone number"),
            email: z.string().describe("Candidate's email address"),
            linkedin: z.string().describe("Candidate's LinkedIn profile URL (without https://, e.g. linkedin.com/in/jake)"),
            github: z.string().describe("Candidate's GitHub profile URL (without https://, e.g. github.com/jake)")
        }),
        education: z.array(z.object({
            institution: z.string().describe("Name of school/university"),
            location: z.string().describe("Location of the school/university (e.g. Georgetown, TX)"),
            degree: z.string().describe("Degree name (e.g. Bachelor of Arts in Computer Science)"),
            minor: z.string().describe("Minor or additional specialization, if any. Leave blank if none."),
            dates: z.string().describe("Date range (e.g. Aug. 2018 -- May 2021)")
        })),
        experience: z.array(z.object({
            company: z.string().describe("Name of the company/employer"),
            location: z.string().describe("Location of company (e.g. College Station, TX)"),
            role: z.string().describe("Job title / position"),
            dates: z.string().describe("Employment dates (e.g. June 2020 -- Present)"),
            bulletPoints: z.array(z.string()).describe("ATS-optimized accomplishment statements using action verbs and metrics. Must have 2-4 points.")
        })),
        projects: z.array(z.object({
            name: z.string().describe("Name of the project"),
            technologies: z.string().describe("Comma-separated technologies used (e.g. Python, Flask, React)"),
            dates: z.string().describe("Project dates (e.g. June 2020 -- Present)"),
            bulletPoints: z.array(z.string()).describe("ATS-optimized description bullets focusing on architecture and impact. Must have 2-3 points.")
        })),
        skills: z.object({
            languages: z.string().describe("Comma-separated programming languages (e.g. Java, Python, SQL)"),
            frameworks: z.string().describe("Comma-separated frameworks (e.g. React, Node.js, Flask)"),
            developerTools: z.string().describe("Comma-separated developer tools (e.g. Git, Docker, GCP)"),
            libraries: z.string().describe("Comma-separated libraries (e.g. pandas, NumPy, Matplotlib)")
        })
    });

    const prompt = `You are an expert ATS Resume Writer, Senior Technical Recruiter, Career Coach, and LaTeX Engineer.
Your job is to rewrite and optimize the candidate's resume/profile for the supplied Job Description.

Given:
1. Candidate's current resume/profile information:
Resume: ${resume}
Self Description: ${selfDescription}

2. Target Job Description:
Job Description: ${jobDescription}

========================
PRIMARY OBJECTIVE
========================
Analyze the candidate's details and rewrite them into a structured JSON representation that highlights relevant skills, keywords, and metrics matching the job description.

========================
STRICT RULES
========================
- CONTENT OPTIMIZATION: Focus on strong action verbs, quantifiable achievements, industry keywords, and technical impact.
- HALLUCINATION RULES: Never invent companies, degrees, dates, certificates, projects, experience, awards, or employment history. You may ONLY improve wording, bullet points, and reorder/highlight/expand existing descriptions.
- Escape LaTeX Special Characters in strings: Ensure characters like &, %, _, $, # are escaped with a backslash where appropriate. Do NOT wrap the JSON keys or describe text inside latex tags. Just escape special characters in the text values.
`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: resumeDataSchema.toJSONSchema(),
        }
    });

    const jsonContent = JSON.parse(response.text);

    // Format heading
    const name = cleanLatexString(jsonContent.heading.name);
    const phone = cleanLatexString(jsonContent.heading.phone);
    const email = cleanLatexString(jsonContent.heading.email);
    const linkedin = cleanLatexString(jsonContent.heading.linkedin);
    const github = cleanLatexString(jsonContent.heading.github);

    // Format education items
    const eduItems = jsonContent.education.map(edu => {
        const minorStr = edu.minor ? `, Minor in ${cleanLatexString(edu.minor)}` : '';
        return `    \\resumeSubheading
      {${cleanLatexString(edu.institution)}}{${cleanLatexString(edu.location)}}
      {${cleanLatexString(edu.degree)}${minorStr}}{${cleanLatexString(edu.dates)}}`;
    }).join('\n');

    // Format experience items
    const expItems = jsonContent.experience.map(exp => {
        const bullets = exp.bulletPoints.map(point => `        \\resumeItem{${cleanLatexString(point)}}`).join('\n');
        return `    \\resumeSubheading
      {${cleanLatexString(exp.role)}}{${cleanLatexString(exp.dates)}}
      {${cleanLatexString(exp.company)}}{${cleanLatexString(exp.location)}}
      \\resumeItemListStart
${bullets}
      \\resumeItemListEnd`;
    }).join('\n\n');

    // Format project items
    const projItems = jsonContent.projects.map(proj => {
        const bullets = proj.bulletPoints.map(point => `        \\resumeItem{${cleanLatexString(point)}}`).join('\n');
        return `    \\resumeProjectHeading
      {\\textbf{${cleanLatexString(proj.name)}} $|$ \\emph{${cleanLatexString(proj.technologies)}}}{${cleanLatexString(proj.dates)}}
      \\resumeItemListStart
${bullets}
      \\resumeItemListEnd`;
    }).join('\n\n');

    // Format skills
    const lang = cleanLatexString(jsonContent.skills.languages);
    const frameworks = cleanLatexString(jsonContent.skills.frameworks);
    const devTools = cleanLatexString(jsonContent.skills.developerTools);
    const libraries = cleanLatexString(jsonContent.skills.libraries);

    // Build complete LaTeX resume based exactly on Jake Gutierrez's template structure
    const latexContent = `\\documentclass[letterpaper,11pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

% Adjust margins
\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.5in}
\\addtolength{\\textheight}{1.0in}

\\urlstyle{same}

\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

% Sections formatting
\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-5pt}]

%-------------------------
% Custom commands
\\newcommand{\\resumeItem}[1]{
  \\item\\small{
    {#1 \\vspace{-2pt}}
  }
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeSubSubheading}[2]{
    \\item
    \\begin{tabular*}{0.97\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\textit{\\small#1} & \\textit{\\small #2} \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeProjectHeading}[2]{
    \\item
    \\begin{tabular*}{0.97\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small#1 & #2 \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeSubItem}[1]{\\resumeItem{#1}\\vspace{-4pt}}

\\renewcommand\\labelitemii{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

%----------HEADING----------
\\begin{center}
    \\textbf{\\Huge \\scshape ${name}} \\\\ \\vspace{1pt}
    \\small ${phone} $|$ \\href{mailto:${email}}{\\underline{${email}}} $|$ 
    \\href{https://${linkedin}}{\\underline{${linkedin}}} $|$ 
    \\href{https://${github}}{\\underline{${github}}}
\\end{center}

%-----------EDUCATION-----------
\\section{Education}
  \\resumeSubHeadingListStart
${eduItems}
  \\resumeSubHeadingListEnd

%-----------EXPERIENCE-----------
\\section{Experience}
  \\resumeSubHeadingListStart
${expItems}
  \\resumeSubHeadingListEnd

%-----------PROJECTS-----------
\\section{Projects}
  \\resumeSubHeadingListStart
${projItems}
  \\resumeSubHeadingListEnd

%-----------PROGRAMMING SKILLS-----------
\\section{Technical Skills}
 \\begin{itemize}[leftmargin=0.15in, label={}]
    \\small{\\item{
     \\textbf{Languages}{: ${lang}} \\\\
     \\textbf{Frameworks}{: ${frameworks}} \\\\
     \\textbf{Developer Tools}{: ${devTools}} \\\\
     \\textbf{Libraries}{: ${libraries}}
    }}
 \\end{itemize}

\\end{document}
`;

    return compileLatexToPdf(latexContent);
}

/**
 * Compiles a LaTeX document to a PDF buffer using Tectonic.
 *
 * NOTE: `execSync` blocks the Node event loop for the duration of the compile.
 * In production this runs inside a BullMQ worker process (see services/pdf.queue.js)
 * so the API process stays responsive; the inline path is the local/no-Redis fallback.
 */
function compileLatexToPdf(latexContent) {
    const tempId = `resume_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const tempDir = os.tmpdir();
    const texPath = path.join(tempDir, `${tempId}.tex`);
    const pdfPath = path.join(tempDir, `${tempId}.pdf`);

    const cleanup = () => {
        if (fs.existsSync(texPath)) fs.unlinkSync(texPath);
        if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
    };

    fs.writeFileSync(texPath, latexContent, 'utf8');

    try {
        // Append common install locations so `tectonic` resolves on macOS (Homebrew),
        // Linux, and Docker. Override with TECTONIC_BIN_DIR if installed elsewhere.
        const extraPaths = [process.env.TECTONIC_BIN_DIR, '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin']
            .filter(Boolean)
            .join(':');
        const env = { ...process.env, PATH: `${process.env.PATH}:${extraPaths}` };
        execSync(`tectonic "${texPath}" --outdir="${tempDir}"`, { stdio: 'pipe', env, timeout: 60000 });
        const pdfBuffer = fs.readFileSync(pdfPath);
        cleanup();
        return pdfBuffer;
    } catch (error) {
        console.error("LaTeX compilation error:", error.message);
        if (error.stdout) console.error("Tectonic stdout:", error.stdout.toString());
        if (error.stderr) console.error("Tectonic stderr:", error.stderr.toString());
        cleanup();
        throw new Error("Failed to compile LaTeX resume. Please check input syntax.");
    }
}

module.exports = {
    generateInterviewReport,
    generateInterviewReportStream,
    generateResumePdf,
    compileLatexToPdf,
    cleanLatexString,
}