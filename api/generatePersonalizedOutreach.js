// api/generatePersonalizedOutreach.js
import OpenAI from "openai";

/**
 * Dynamic audience-size tone guidance based on subscriber count
 */
function getAudienceTierGuidance(subscribers = 0) {
  const subs = Number(subscribers) || 0;
  if (subs >= 100000) {
    return `Large Channel (${subs.toLocaleString()} subs): Keep tone crisp, respectful, and ROI-focused. Assume they or a manager/agent read their inbox—get to the point fast and emphasize scale, zero extra production load, and brand safety.`;
  }
  if (subs >= 10000) {
    return `Mid-Size Sweet Spot (${subs.toLocaleString()} subs): Casual, peer-to-peer, and direct. They usually read their own email and are open to high-value, low-effort revenue streams that serve their viewers.`;
  }
  return `Growing Channel (${subs.toLocaleString()} subs): Warm, personal, and collaborative. Emphasize helping them monetize their existing content and grow together with zero upfront cost or friction.`;
}

/**
 * Dynamic monetization-status angle based on detected monetization signals
 */
function getMonetizationAngle(currentMonetization = "Unknown") {
  const lower = String(currentMonetization || "").toLowerCase();
  if (lower.includes("sponsor") || lower.includes("brand")) {
    return `Already Doing Sponsorships: Acknowledge they work with brands/sponsors. Pitch this as a complementary, non-competing revenue stream (e.g., filling unsold slots or adding passive description/pinned-comment links) that never cannibalizes existing deals.`;
  }
  if (lower.includes("course") || lower.includes("coaching") || lower.includes("digital product")) {
    return `Already Selling Own Offer: Acknowledge their existing offer/product. Position this as a complementary gap-filler that helps their viewers with a problem they don't currently cover—making them look like a hero to their audience.`;
  }
  if (lower.includes("affiliate") || lower.includes("merch") || lower.includes("crowdfunding")) {
    return `Partial Monetization (${currentMonetization}): Position this as a higher-converting, recurring or passive layer on top of what they already do, requiring zero extra filming.`;
  }
  return `Not Heavily Monetizing / Unknown: Lead with curiosity about what their viewers ask for most, and frame this as effortless passive income from content they already created (pinned comments, description links, or end screens—no new video required).`;
}

/**
 * Resolve the channel owner's real first name from 5 sources and generate a
 * 6-step cold email sequence sharing a single master thread Subject Line.
 */
export async function generatePersonalizedOutreach(channelData) {
  const {
    channelName = "",
    channelHandle = "",
    description = "",
    recentVideos = [],
    recentComments = [],
    videoTranscript = "",
    contactEmail = "",
    ownerName = "",
    currentMonetization = "Unknown",
    monetizationPotential = "",
    subscribers = 0,
    engagementRate = 0,
    productContext = null,
    acquisitionContext = null,
    deadLinkContext = null,
    openaiApiKey
  } = channelData;

  const apiKey = openaiApiKey || process.env.OPENAI_API_KEY;
  const topVideoTitle = recentVideos.length > 0 ? recentVideos[0].title : "your recent content";
  const hasProduct = !!(productContext && productContext.name && productContext.name.trim().length > 0);
  const isAcquisition = !!(acquisitionContext && acquisitionContext.dealGoal);
  const isDeadLink = !!(deadLinkContext && deadLinkContext.deadUrl);
  
  if (!apiKey) {
    console.warn("⚠️ No OpenAI API key provided, building structured fallback sequence");
    const fallbackIdentity = detectFallbackOwnerIdentity({
      channelName,
      channelHandle,
      description,
      recentVideos,
      recentComments,
      videoTranscript,
      contactEmail,
      preSuppliedOwner: ownerName
    });
    return generateFallbackSequence(
      channelName,
      fallbackIdentity.ownerName,
      fallbackIdentity.greetingName,
      topVideoTitle,
      monetizationPotential,
      productContext
    );
  }

  const openai = new OpenAI({ apiKey });

  const videoDetails = recentVideos
    .slice(0, 5)
    .map(v => `- Title: "${v.title}"${v.description ? ` | Desc snippet: "${v.description.replace(/\n+/g, " ").slice(0, 140)}"` : ""}`)
    .join("\n") || "No recent videos available";

  const commentText = recentComments
    .slice(0, 20)
    .map(c => `- "${c.replace(/\n+/g, " ").slice(0, 160)}"`)
    .join("\n") || "No specific comments mined (infer high-intent audience questions based on video topics).";

  const transcriptSnippet = videoTranscript
    ? videoTranscript.replace(/\s+/g, " ").trim().slice(0, 700)
    : "No transcript available";

  const audienceTierGuidance = getAudienceTierGuidance(subscribers);
  const monetizationAngle = getMonetizationAngle(currentMonetization);

  const identityInstructions = `### STEP 1: IDENTIFY THE CHANNEL OWNER'S REAL NAME
Inspect ALL 5 evidence sources below to determine the real human host/creator's first name:
1. Channel Title & Handle: Look for embedded names (e.g., "The STRONG Roofer w/ Adam Bensman" -> "Adam", "DIY's by Carolina" -> "Carolina", "@johnmcgrath" -> "John").
2. Channel About / Description: Look for self-introductions ("Hi, I'm Ben...", "My name is Lauren...", "Hosted by Mike...", or co-hosts like "with Dan and Steve" -> "Dan & Steve").
3. Video Opening Transcript: Look for verbal intros in the first 60 seconds ("Hey everyone, Sherwood here...", "Welcome back, I'm Sarah...").
4. Viewer Comments: Look for commenters addressing the creator directly ("Great video Nathan!", "Thanks for sharing this, Gino!").
5. Video Descriptions & Email Prefix: Look for "Host: ...", personal sign-offs, or a personal first name in the email prefix (e.g., "alex@..." -> "Alex"; ignore generic prefixes like "info@", "contact@", "support@", "media@").

Name Output Rules:
- "ownerName": Return ONLY the human first name (e.g., "Adam", "Sarah") or co-hosts (e.g., "Dan & Steve"). If the channel is a faceless brand, news station, or company with NO identifiable human host, return "".
- "greetingName": If "ownerName" is found, set "greetingName" equal to "ownerName". If no human host exists (faceless brand), set "greetingName" to "${channelName} team" (e.g., "Toll Brothers team") so greetings read naturally as "Hey ${channelName} team,".`;

  const universalCopyRules = `### UNIVERSAL COPYWRITING & QUALITY GUARDRAILS
- IMPOSSIBLE TO COPY-PASTE: Every Email 1 must reference specific details from their recent video, comments, or niche terminology so it could never be sent to another creator.
- HERO & ZERO-WORK FRAMING: Make the creator look like a hero to their subscribers by solving a real audience pain point—and emphasize low/zero extra effort (e.g., pinned comments, description links, end screens, no new video required).
- AUDIENCE-SIZE TONE: ${audienceTierGuidance}
- MONETIZATION ANGLE: ${monetizationAngle}
- BANNED PHRASES: NEVER use "I love your channel", "I hope this email finds you well", "I wanted to reach out today", "synergies", "value proposition", or cheesy gimmick jokes ("fell down a well", "abducted by aliens").
- EASY-TO-ANSWER QUESTIONS: End every email with ONE simple, low-friction, binary or easy-to-answer question (never make them think hard or answer open-ended essays).
- STYLE: Use natural contractions ("I'm", "you're", "wouldn't"), short conversational paragraphs, plain ASCII punctuation only (straight quotes ' and ", standard hyphens -), and zero emojis.`;

  let systemPrompt = "";
  let userPrompt = "";

  if (isAcquisition) {
    const goalLabel = acquisitionContext.dealGoal === "buy"
      ? "a confidential channel acquisition (buying the channel outright)"
      : acquisitionContext.dealGoal === "jv"
        ? "a 50/50 joint venture / operator partnership (we handle monetization, sponsorships, or growth while they keep ownership)"
        : "either a confidential channel acquisition or a 50/50 joint venture partnership";

    systemPrompt = `You are a grounded, down-to-earth media operator (NOT a stiff corporate investor or private equity broker).
First, determine the channel owner's real name. Second, write a respectful, high-trust 6-step cold email sequence exploring ${goalLabel} for "${channelName}".

${identityInstructions}

${universalCopyRules}

### STEP 2: 6-EMAIL THREAD SEQUENCE STRATEGY (SINGLE MASTER SUBJECT LINE)
Generate ONE master "subjectLine" for Email 1 (short 2-5 words extracted from their channel or recent video; all follow-ups stay inside the same thread):
1. Email 1 (Specific Observation & Direct Question - ~50-65 words):
   - Open with "Hey [greetingName],"
   - Reference their recent video ("${topVideoTitle}") with a specific, genuine observation about the authority they've built in ${acquisitionContext.niche || "their niche"}. Ask plainly whether they've ever considered ${goalLabel}.
2. Email 2 (Normal Operator Positioning - ~55-70 words):
   - Open with "Hey [greetingName]," Explain simply that we're a small operator team (not a corporate roll-up) that acquires or partners on established YouTube channels and keeps the audience trust intact. Highlight that they wouldn't have to lift a finger on the business/monetization side.
3. Email 3 (Owner-First Ballpark Offer - ~50-65 words):
   - Open with "Hey [greetingName]," Offer to hear what kind of number or partnership setup would actually make sense for them—zero pressure, completely confidential, and happy to work around their goals.
4. Email 4 (Flexible Structure & Zero-Work JV Option - ~45-60 words):
   - Open with "Hey [greetingName]," Emphasize flexibility (full exit, partial buyout, or a hands-off 50/50 JV where we monetize their existing library via description links, pinned comments, and offers). Ask if a quick 10-minute chat makes sense.
5. Email 5 (Low-Friction 2-Line Bump - ~25-35 words):
   - Open with "Hey [greetingName]," Brief check-in asking if exploring a sale or hands-off partnership is on their radar this year.
6. Email 6 (Graceful Close - ~35-45 words):
   - Open with "Hey [greetingName]," Respectful breakup asking if you should close the file for now while leaving the door open down the road.

Return ONLY valid JSON with this exact schema:
{
  "ownerName": "First name or empty string if brand",
  "greetingName": "First name or '[Channel Name] team'",
  "subjectLine": "Short 2-5 word master thread subject line",
  "monetizationPotential": "Est. ${acquisitionContext.estMonthlyRevenueRange || "Monetized"} (${acquisitionContext.dealGoal === "buy" ? "Acquisition" : "JV / Acquisition"})",
  "sequence": [
    { "step": 1, "title": "Direct Acquisition / JV Inquiry", "body": "..." },
    { "step": 2, "title": "Operator Fit & Audience Trust", "body": "..." },
    { "step": 3, "title": "Confidential Ballpark / Terms", "body": "..." },
    { "step": 4, "title": "Flexible Exit or Hands-Off JV", "body": "..." },
    { "step": 5, "title": "Low-Friction 2-Line Bump", "body": "..." },
    { "step": 6, "title": "Graceful Close", "body": "..." }
  ]
}`;

    userPrompt = `Target Channel Evidence:
Channel Name: ${channelName}
Channel Handle: ${channelHandle || "N/A"}
Contact Email: ${contactEmail || "N/A"}
Subscribers: ${subscribers}
Engagement Rate: ${engagementRate}%
Estimated Monthly AdSense Range: ${acquisitionContext.estMonthlyRevenueRange || "N/A"}
Activity Signal: ${acquisitionContext.activitySignal || "Active"}

Channel About / Description:
${description || "N/A"}

Latest Video Opening Transcript (First ~60s):
${transcriptSnippet}

Recent Videos:
${videoDetails}

Viewer Comments:
${commentText}`;
  } else if (isDeadLink) {
    const offerName = deadLinkContext.replacementOffer || "a relevant, high-converting replacement resource";
    const splitTerms = deadLinkContext.profitSplit || "a 50/50 profit split";
    const daysAgo = deadLinkContext.daysSinceLastComment;
    let recencyPhrase = "";
    if (daysAgo !== null && daysAgo !== undefined) {
      if (daysAgo <= 14) recencyPhrase = `within the last ${Math.max(1, daysAgo)} days`;
      else if (daysAgo <= 45) recencyPhrase = "within the last month";
      else recencyPhrase = "within the last couple months";
    }
    const trafficProof = recencyPhrase
      ? `viewers are still actively commenting on this older video (most recent comment was ${recencyPhrase})`
      : `this older video has ${Number(deadLinkContext.videoViews || 0).toLocaleString()} views and still ranks in search`;

    systemPrompt = `You are a helpful YouTube monetization operator specializing in recovering lost revenue from broken or expired description links on older evergreen videos.
First, determine the channel owner's real name. Second, write a high-trust 6-step cold email sequence alerting "${channelName}" to a dead link on one of their active videos and pitching a zero-work link swap.

${identityInstructions}

${universalCopyRules}

### STEP 2: 6-EMAIL THREAD SEQUENCE STRATEGY (SINGLE MASTER SUBJECT LINE)
Generate ONE master "subjectLine" for Email 1 (short 2-5 words referencing the broken link on their video; all follow-ups stay inside the same thread):
1. Email 1 (Helpful Heads-Up & Easy Question - ~55-70 words):
   - Open with "Hey [greetingName],"
   - Mention you were watching their video "${deadLinkContext.videoTitle}" and noticed ${trafficProof} (NEVER say "X days later" - always frame it as recent activity on an older video), but the link in the description (${deadLinkContext.deadUrl}) is currently ${deadLinkContext.isExpired ? "expired/dead" : "broken"}. Ask plainly if they're open to swapping it to a working resource (${offerName}) on ${splitTerms} so those clicks aren't going to waste.
2. Email 2 (Zero-Work 10-Second Swap - ~50-65 words):
   - Open with "Hey [greetingName]," Emphasize this requires zero new filming—literally a 10-second description edit (or pinned comment) on a video they already made. Highlight how ${offerName} helps their viewers solve the exact topic of that video.
3. Email 3 (Preview / Zero-Risk Offer - ~50-65 words):
   - Open with "Hey [greetingName]," Offer to send over the exact replacement link and tracking details so they can inspect ${offerName} firsthand before changing anything.
4. Email 4 (Passive Recovery Angle - ~45-60 words):
   - Open with "Hey [greetingName]," Remind them that evergreen YouTube search traffic keeps sending clicks to that dead URL every week, and swapping it turns wasted clicks into passive recurring/partner income.
5. Email 5 (Low-Friction 2-Line Bump - ~25-35 words):
   - Open with "Hey [greetingName]," Quick check-in asking if they'd like to swap out that dead link on "${deadLinkContext.videoTitle}".
6. Email 6 (Graceful Close - ~35-45 words):
   - Open with "Hey [greetingName]," Respectful breakup letting them know they're welcome to fix the link on their own either way, and leaving the door open if they ever want to partner.

Return ONLY valid JSON with this exact schema:
{
  "ownerName": "First name or empty string if brand",
  "greetingName": "First name or '[Channel Name] team'",
  "subjectLine": "Short 2-5 word master thread subject line",
  "monetizationPotential": "Dead Link Swap (${deadLinkContext.rootDomain} -> ${offerName})",
  "sequence": [
    { "step": 1, "title": "Dead Link Heads-Up & Swap Pitch", "body": "..." },
    { "step": 2, "title": "10-Second Zero-Work Fix", "body": "..." },
    { "step": 3, "title": "Preview Replacement Resource", "body": "..." },
    { "step": 4, "title": "Passive Click Recovery", "body": "..." },
    { "step": 5, "title": "Low-Friction 2-Line Bump", "body": "..." },
    { "step": 6, "title": "Graceful Close", "body": "..." }
  ]
}`;

    userPrompt = `Target Channel Evidence:
Channel Name: ${channelName}
Channel Handle: ${channelHandle || "N/A"}
Contact Email: ${contactEmail || "N/A"}
Subscribers: ${subscribers}
Video With Dead Link: "${deadLinkContext.videoTitle}" (${deadLinkContext.videoUrl})
Dead/Expired URL: ${deadLinkContext.deadUrl} (${deadLinkContext.statusLabel})
Traffic Proof: ${trafficProof}
Proposed Replacement Offer: ${offerName}
Proposed Terms: ${splitTerms}

Channel About / Description:
${description || "N/A"}

Viewer Comments:
${commentText}`;
  } else if (hasProduct) {
    const prodName = productContext.name.trim();
    const prodCategory = productContext.category || "Digital Product / Service";
    const prodDesc = productContext.description || "A specialized solution for their audience";
    const prodPrice = productContext.price ? `$${productContext.price}` : "competitive pricing";
    const prodBuyer = productContext.buyerPersona || "their core viewers";
    const dealType = productContext.dealType || "Affiliate / Joint Venture Partnership";
    const dealTerms = productContext.commissionOrBudget || "generous revenue share";

    systemPrompt = `You are an elite YouTube JV partnership strategist and cold outreach copywriter.
First, determine the channel owner's real name. Second, write a high-converting 6-step cold email sequence pitching the creator on partnering to promote "${prodName}" to their audience.

${identityInstructions}

${universalCopyRules}

### STEP 2: 6-EMAIL THREAD SEQUENCE STRATEGY (SINGLE MASTER SUBJECT LINE)
Generate ONE master "subjectLine" for Email 1 (short 2-5 words tied to their recent video or audience pain point; all follow-ups stay inside the same thread):
1. Email 1 (Specific Research & Viewer Pain Point Hook - ~55-75 words):
   - Open with "Hey [greetingName],"
   - Reference a specific recent video ("${topVideoTitle}") and point out a tangible pain point or recurring question from their viewer comments (or inferred buyer struggle) using their niche lingo. Do NOT hard-pitch yet—create a curiosity gap and ask one easy binary question about whether they're open to partnered solutions that help their viewers solve that exact problem.
2. Email 2 (Audience Hero Fit & Zero-Work Terms - ~60-80 words):
   - Open with "Hey [greetingName]," (sent 2 days later in the same thread). Introduce "${prodName}" (${prodDesc}) at ${prodPrice} as a way to make their subscribers appreciate them even more. Share the deal structure (${dealType} - ${dealTerms}) and emphasize zero extra filming (pinned comments, description links, or end screens on existing videos).
3. Email 3 (Zero-Friction Sample / Walkthrough Offer - ~55-75 words):
   - Open with "Hey [greetingName]," (sent 3 days later). Offer complimentary VIP access or a quick 2-minute walkthrough of "${prodName}" so they can verify the quality for their audience firsthand with zero obligation.
4. Email 4 (Passive Revenue & Audience Trust Angle - ~50-65 words):
   - Open with "Hey [greetingName]," Contrast one-off low-CPM ad reads with a relevant partner offer (${dealTerms}) on a ${prodPrice} solution their viewers (${prodBuyer}) actively need. Ask if they're open to a quick 5-minute chat.
5. Email 5 (Low-Friction 2-Line Bump - ~25-35 words):
   - Open with "Hey [greetingName]," Acknowledge their busy filming schedule. Ask a simple yes/no question on whether exploring a zero-work partnership around "${prodName}" is on their radar this month.
6. Email 6 (Permission to Close File / Graceful Breakup - ~40-50 words):
   - Open with "Hey [greetingName]," Respectful breakup asking if you should close the file on this while leaving the door open down the road.

Return ONLY valid JSON with this exact schema:
{
  "ownerName": "First name or empty string if brand",
  "greetingName": "First name or '[Channel Name] team'",
  "subjectLine": "Short 2-5 word master thread subject line",
  "monetizationPotential": "Promote ${prodName} (${dealTerms})",
  "sequence": [
    { "step": 1, "title": "Observation & Viewer Pain Point", "body": "..." },
    { "step": 2, "title": "Product Fit & Zero-Work Terms", "body": "..." },
    { "step": 3, "title": "Free Access / Sample Offer", "body": "..." },
    { "step": 4, "title": "Revenue & Conversion Angle", "body": "..." },
    { "step": 5, "title": "Low-Friction 2-Line Bump", "body": "..." },
    { "step": 6, "title": "Permission to Close File", "body": "..." }
  ]
}`;

    userPrompt = `Target Creator Evidence:
Channel Name: ${channelName}
Channel Handle: ${channelHandle || "N/A"}
Contact Email: ${contactEmail || "N/A"}
Pre-detected Name Hint: ${ownerName || "None"}
Subscribers: ${subscribers}
Engagement Rate: ${engagementRate}%
Current Monetization Signals: ${currentMonetization}

Channel About / Description:
${description || "N/A"}

Latest Video Opening Transcript (First ~60s):
${transcriptSnippet}

Recent Videos:
${videoDetails}

Viewer Comments:
${commentText}`;
  } else {
    systemPrompt = `You are an elite YouTube JV partnership director and cold email copywriter.
First, determine the channel owner's real name. Second, write a high-converting 6-step cold email sequence reaching out to partner on monetizing their audience.

${identityInstructions}

${universalCopyRules}

### STEP 2: 6-EMAIL THREAD SEQUENCE STRATEGY (SINGLE MASTER SUBJECT LINE)
Generate ONE master "subjectLine" for Email 1 (short 2-5 words extracted from their recent video or channel; all follow-ups stay inside the same thread):
1. Email 1 (Specific Research & Comment Pain Point Hook - ~50-70 words):
   - Open with "Hey [greetingName],"
   - Reference a specific recent video ("${topVideoTitle}") and a tangible, recurring question or pain point from their viewer comments using their niche lingo. Ask one easy binary question about whether they have an offer addressing that yet or are strictly focused on video production.
2. Email 2 (The Monetization Gap & Zero-Work Angle - ~50-65 words):
   - Open with "Hey [greetingName]," (sent 2 days later in the same thread). Tie their current setup (${currentMonetization}) to their untapped potential (${monetizationPotential || "digital products / community"}). Emphasize that we can handle the heavy lifting so they don't have to lift a finger beyond simple links/pinned comments.
3. Email 3 (The Value Asset Offer - ~60-80 words):
   - Open with "Hey [greetingName]," (sent 3 days later). Offer a customized 1-page outline showing how to structure, price, and launch this asset so their subscribers appreciate them even more—without feeling salesy. Ask if they want you to send the 1-page breakdown.
4. Email 4 (Stability & Owned Asset Angle - ~45-60 words):
   - Open with "Hey [greetingName]," Contrast volatile AdSense / sponsor RPMs with the predictability of an owned or partnered asset that solves their viewers' top comment struggle. Ask for a brief 5-minute chat.
5. Email 5 (Low-Friction 2-Line Bump - ~25-35 words):
   - Open with "Hey [greetingName]," Acknowledge their busy filming/editing schedule. Ask a simple yes/no question on whether adding passive audience revenue is on their roadmap this quarter.
6. Email 6 (Permission to Close File / Graceful Breakup - ~40-50 words):
   - Open with "Hey [greetingName]," Respectful breakup asking if you should close the file for now while leaving the door open anytime.

Return ONLY valid JSON with this exact schema:
{
  "ownerName": "First name or empty string if brand",
  "greetingName": "First name or '[Channel Name] team'",
  "subjectLine": "Short 2-5 word master thread subject line",
  "monetizationPotential": "1-2 phrase opportunity summary",
  "sequence": [
    { "step": 1, "title": "Observation & Pain Point Hook", "body": "..." },
    { "step": 2, "title": "The Monetization Gap", "body": "..." },
    { "step": 3, "title": "The Value Asset Offer", "body": "..." },
    { "step": 4, "title": "Social Proof & Volatility Angle", "body": "..." },
    { "step": 5, "title": "Low-Friction 2-Line Bump", "body": "..." },
    { "step": 6, "title": "Permission to Close File", "body": "..." }
  ]
}`;

    userPrompt = `Creator Evidence:
Channel Name: ${channelName}
Channel Handle: ${channelHandle || "N/A"}
Contact Email: ${contactEmail || "N/A"}
Pre-detected Name Hint: ${ownerName || "None"}
Subscribers: ${subscribers}
Engagement Rate: ${engagementRate}%
Current Monetization Signals: ${currentMonetization}
Target Monetization Potential: ${monetizationPotential || "Not specified (derive best fit)"}

Channel About / Description:
${description || "N/A"}

Latest Video Opening Transcript (First ~60s):
${transcriptSnippet}

Recent Videos:
${videoDetails}

Viewer Comments:
${commentText}`;
  }

  try {
    console.log(`🚀 Generating 6-step outreach sequence & resolving owner name for ${channelName}...`);

    const response = await openai.chat.completions.create({
      model: "gpt-5.4-mini",
      temperature: 0.7,
      max_completion_tokens: 1500,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" }
    });

    const parsed = JSON.parse(response.choices[0].message.content);
    const seq = Array.isArray(parsed.sequence) ? parsed.sequence : [];

    const clean = (str = "") => String(str)
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")   // Smart single quotes / apostrophes -> '
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')   // Smart double quotes -> "
      .replace(/[\u2013\u2014]/g, "-")               // En-dash / Em-dash -> -
      .replace(/\u2026/g, "...")                     // Ellipsis -> ...
      .replace(/\u00A0/g, " ")                       // Non-breaking space -> space
      .trim();

    const cleanedSeq = seq.map(item => ({
      ...item,
      title: clean(item.title || ""),
      body: clean(item.body || "")
    }));

    const resolvedOwner = clean(parsed.ownerName || "");
    const resolvedGreeting = clean(parsed.greetingName || "") || (resolvedOwner || `${channelName} team`);
    const masterSubject = clean(parsed.subjectLine || "") || `Question on ${topVideoTitle.slice(0, 30)}`;

    console.log(`👤 Resolved owner for "${channelName}": ${resolvedOwner || "(Faceless Brand -> " + resolvedGreeting + ")"}`);

    return {
      ownerName: resolvedOwner,
      greetingName: resolvedGreeting,
      subjectLine: masterSubject,
      monetizationPotential: clean(parsed.monetizationPotential || (hasProduct ? `Promote ${productContext.name}` : (monetizationPotential || "Digital Products & Paid Community"))),
      sequence: cleanedSeq,
      email1Body: cleanedSeq[0]?.body || "",
      email2Body: cleanedSeq[1]?.body || "",
      email3Body: cleanedSeq[2]?.body || "",
      email4Body: cleanedSeq[3]?.body || "",
      email5Body: cleanedSeq[4]?.body || "",
      email6Body: cleanedSeq[5]?.body || ""
    };
  } catch (err) {
    console.error("❌ OpenAI sequence generation failed, using fallback sequence:", err.message);
    const fallbackIdentity = detectFallbackOwnerIdentity({
      channelName,
      channelHandle,
      description,
      recentVideos,
      recentComments,
      videoTranscript,
      contactEmail,
      preSuppliedOwner: ownerName
    });
    return generateFallbackSequence(
      channelName,
      fallbackIdentity.ownerName,
      fallbackIdentity.greetingName,
      topVideoTitle,
      monetizationPotential,
      productContext
    );
  }
}

/**
 * Deterministic multi-source regex fallback if OpenAI is unreachable
 */
function detectFallbackOwnerIdentity({
  channelName = "",
  description = "",
  recentComments = [],
  videoTranscript = "",
  contactEmail = "",
  preSuppliedOwner = ""
}) {
  if (preSuppliedOwner && preSuppliedOwner.trim() && preSuppliedOwner.trim().toLowerCase() !== channelName.trim().toLowerCase()) {
    const clean = preSuppliedOwner.trim();
    return { ownerName: clean, greetingName: clean };
  }

  // 1. Check Channel Name patterns ("w/ Adam Bensman", "with Sarah", "by Carolina")
  const titleMatch = channelName.match(/(?:\bw\/|\bwith|\bby)\s+([A-Z][a-z]{2,15})\b/);
  if (titleMatch) {
    return { ownerName: titleMatch[1], greetingName: titleMatch[1] };
  }

  // 2. Check Description & Transcript ("I'm Ben", "My name is Lauren", "Mike here", "Host: Alex")
  const combinedBio = `${description}\n${videoTranscript}`;
  const bioMatch = combinedBio.match(/(?:\bI['’]m|\bI am|\bMy name is|\bhosted by|\bHost:)\s+([A-Z][a-z]{2,15})\b/i)
    || combinedBio.match(/\b([A-Z][a-z]{2,15})\s+here\b/);
  if (bioMatch) {
    const name = bioMatch[1].charAt(0).toUpperCase() + bioMatch[1].slice(1).toLowerCase();
    return { ownerName: name, greetingName: name };
  }

  // 3. Check Viewer Comments ("Thanks Nathan!", "Great video Sherwood")
  const commentsBlob = recentComments.join(" ");
  const commentMatch = commentsBlob.match(/(?:\bThanks|\bThank you|\bGreat video|\bAwesome video|\bLove your videos),?\s+([A-Z][a-z]{2,15})\b/);
  if (commentMatch) {
    return { ownerName: commentMatch[1], greetingName: commentMatch[1] };
  }

  // 4. Check personal email prefix (e.g., "alex@..." -> "Alex")
  if (contactEmail && contactEmail.includes("@")) {
    const prefix = contactEmail.split("@")[0].replace(/[^a-zA-Z]/g, "");
    const genericPrefixes = new Set(["info", "contact", "support", "hello", "admin", "sales", "team", "media", "business", "inquiries", "office", "help", "pr", "press"]);
    if (prefix.length >= 3 && prefix.length <= 12 && !genericPrefixes.has(prefix.toLowerCase())) {
      const capitalized = prefix.charAt(0).toUpperCase() + prefix.slice(1).toLowerCase();
      return { ownerName: capitalized, greetingName: capitalized };
    }
  }

  // Faceless brand fallback
  return {
    ownerName: "",
    greetingName: `${channelName || "there"} team`
  };
}

function generateFallbackSequence(channelName, ownerName, greetingName, topVideoTitle, monetizationPotential, productContext = null) {
  const hasProduct = !!(productContext && productContext.name);
  const opportunity = hasProduct
    ? `Promote ${productContext.name} (${productContext.commissionOrBudget || "Partner Split"})`
    : (monetizationPotential || "paid project guides & community");
  const masterSubject = `Question on ${topVideoTitle.slice(0, 30)}`;

  const seq = hasProduct ? [
    {
      step: 1,
      title: "Observation & Viewer Pain Point",
      body: `Hey ${greetingName},\n\nWatched your recent video on "${topVideoTitle}" and noticed viewers in the comments asking for deeper help with the exact problem our ${productContext.name} solves.\n\nDo you ever partner with relevant ${productContext.category || "tools"} that directly help your viewers?`
    },
    {
      step: 2,
      title: "Product Fit & Zero-Work Terms",
      body: `Hey ${greetingName},\n\nFollowing up on my last note. We built ${productContext.name} (${productContext.description || ""}) specifically for ${productContext.buyerPersona || "your audience"}.\n\nWe're offering creators a ${productContext.dealType || "partner"} structure (${productContext.commissionOrBudget || "40% commission"}) on a $${productContext.price || "49"} offer - no extra video needed, just simple description or pinned-comment links. Open to checking it out?`
    },
    {
      step: 3,
      title: "Free Access / Sample Offer",
      body: `Hey ${greetingName},\n\nHappy to set you up with complimentary access to ${productContext.name} so you can test it firsthand with zero obligation.\n\nWant me to send over a VIP login link?`
    },
    {
      step: 4,
      title: "Revenue & Conversion Angle",
      body: `Hey ${greetingName},\n\nBecause your viewers already trust your recommendations, a relevant offer like ${productContext.name} converts significantly higher than generic sponsor reads.\n\nOpen to a quick 5-minute chat next week?`
    },
    {
      step: 5,
      title: "Low-Friction 2-Line Bump",
      body: `Hey ${greetingName},\n\nKnow you're busy filming and editing. Is testing ${productContext.name} for a potential partnership on your radar this month?`
    },
    {
      step: 6,
      title: "Permission to Close File",
      body: `Hey ${greetingName},\n\nHaven't heard back, so I assume now isn't the right time - completely understand.\n\nI'll close your file for now. Feel free to reach back out anytime if you'd like to partner!`
    }
  ] : [
    {
      step: 1,
      title: "Observation & Pain Point Hook",
      body: `Hey ${greetingName},\n\nWatched your recent video on "${topVideoTitle}" and noticed in the comments that viewers consistently ask for deeper, step-by-step guidance.\n\nAre you currently building anything to address that audience demand, or primarily focused on video creation right now?`
    },
    {
      step: 2,
      title: "The Monetization Gap",
      body: `Hey ${greetingName},\n\nFollowing up on my last note. With your subscriber base, there is clear untapped room for ${opportunity}.\n\nMost channels in your niche miss this because AdSense and brand sponsorships take up all their bandwidth. Would you be open to seeing a 3-step outline of how to turn those viewer questions into recurring revenue?`
    },
    {
      step: 3,
      title: "The Value Asset Offer",
      body: `Hey ${greetingName},\n\nPut together a quick 1-page breakdown of how a ${opportunity} could be structured for ${channelName} without adding more than 2 hours/week to your production workflow.\n\nHappy to send over the PDF if you're interested?`
    },
    {
      step: 4,
      title: "Social Proof & Volatility Angle",
      body: `Hey ${greetingName},\n\nRelying on sponsor deals and volatile YouTube RPMs can feel like a treadmill. Building an owned product that directly answers your viewers' top questions creates predictable monthly revenue.\n\nOpen to a brief 5-minute chat next week to share ideas?`
    },
    {
      step: 5,
      title: "Low-Friction 2-Line Bump",
      body: `Hey ${greetingName},\n\nKnow you're busy filming and editing. Are you still exploring new ways to monetize ${channelName} this quarter, or should I take a step back?`
    },
    {
      step: 6,
      title: "Permission to Close File",
      body: `Hey ${greetingName},\n\nHaven't heard back, so I assume this isn't a priority right now - completely understand.\n\nI'll close your file for now. If you ever want to build an owned revenue engine for your audience, feel free to reach back out anytime!`
    }
  ];

  return {
    ownerName,
    greetingName,
    subjectLine: masterSubject,
    monetizationPotential: opportunity,
    sequence: seq,
    email1Body: seq[0].body,
    email2Body: seq[1].body,
    email3Body: seq[2].body,
    email4Body: seq[3].body,
    email5Body: seq[4].body,
    email6Body: seq[5].body
  };
}
