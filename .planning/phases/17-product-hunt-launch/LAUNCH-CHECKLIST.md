# Product Hunt Launch Checklist

## PH-01: Assets

### Thumbnail (240x240 px)
- [ ] Create square thumbnail with TheCVbuilder logo
- [ ] Use primary brand color (#1a365d or primary theme color)
- [ ] Include FileText icon or simple CV representation
- [ ] Save as: `assets/ph-thumbnail-240x240.png`

### Gallery Images (1270x760 px)
Create 2-4 gallery images showing:

**Image 1: Hero Shot**
- Split screen: Landing page on left, CV preview on right
- Headline overlay: "Build CVs that get past ATS systems"
- Save as: `assets/ph-gallery-hero.png`

**Image 2: Features Overview**
- 4-quadrant layout showing key features:
  - ATS Optimization
  - AI Assistance
  - PDF & DOCX Export
  - Premium Templates
- Save as: `assets/ph-gallery-features.png`

**Image 3: Template Showcase**
- Grid of template thumbnails showing variety
- "8+ ATS-Safe Templates" headline
- Save as: `assets/ph-gallery-templates.png`

**Image 4: AI Features (optional)**
- Screenshot of bullet improvement suggestions
- "AI-Powered Improvements" headline
- Save as: `assets/ph-gallery-ai.png`

---

## PH-02: Copy

### Tagline (under 60 characters)
```
Build ATS-optimized CVs that get you interviews
```
(55 characters)

Alternative options:
- "Create professional CVs that pass ATS screening" (49 chars)
- "AI-powered CV builder with ATS optimization" (45 chars)

### Maker Comment

```
Hey Product Hunt!

I built TheCVbuilder because I was frustrated watching friends get rejected
by automated screening systems before a human ever saw their CV.

98% of Fortune 500 companies use ATS (Applicant Tracking Systems) to filter
resumes. Most CVs never make it through. That's the problem we're solving.

What makes us different:
- Templates designed specifically for ATS parsing (no tables, graphics, or
  fancy formatting that breaks machines)
- AI that improves your bullet points while keeping the ATS-friendly format
- Job description analysis to find missing keywords
- Instant PDF and DOCX export

Free tier: 1 CV, 4 templates, PDF export
Pro tier ($9/mo): Unlimited CVs, all templates, DOCX, AI features

I'm here all day to answer questions! What's your worst job application
rejection story?

Thanks for checking us out!
```

---

## PH-03: Railway Configuration

### Horizontal Scaling
```yaml
# railway.json
{
  "build": {
    "builder": "nixpacks"
  },
  "deploy": {
    "numReplicas": 2,
    "restartPolicyType": "ON_FAILURE"
  }
}
```

During launch, increase replicas to 3-4.

### Landing Page Caching
Next.js already statically generates the landing page (`○` indicator in build).

Additional Railway config for CDN caching:
```
# Set in Railway dashboard or via environment
NEXT_PUBLIC_CACHE_HEADERS=max-age=3600,s-maxage=86400
```

### Database Connection Pool
Ensure PostgreSQL has sufficient connections:
- Normal: 10 connections
- Launch day: 20-30 connections

### Monitoring
- Set up Railway usage alerts
- Monitor error rates in logs
- Have rollback plan ready

---

## PH-04: Coming Soon Page

### Setup Steps
1. Go to producthunt.com/posts/new
2. Select "Ship your product"
3. Fill in basic info:
   - Name: TheCVbuilder
   - Tagline: (from above)
   - Website: https://thecvbuilder.com
   - Category: Productivity, AI
4. Upload thumbnail
5. Enable "Collect subscribers"
6. Share Coming Soon link on:
   - Twitter/X
   - LinkedIn
   - Relevant subreddits (r/jobs, r/resumes, r/careerguidance)
   - Indie Hackers

### Subscriber Goal
- Target: 100+ subscribers before launch
- Post updates to build anticipation

---

## Pre-Launch Checklist

### 1 Week Before
- [ ] All assets created and uploaded
- [ ] Coming Soon page live
- [ ] Railway scaled for traffic
- [ ] Error monitoring configured
- [ ] Social posts scheduled

### 1 Day Before
- [ ] Final testing of all flows
- [ ] Database backed up
- [ ] Team alerted for launch day support
- [ ] Maker comment ready

### Launch Day
- [ ] Post goes live at 12:01 AM PT
- [ ] Share on all social channels
- [ ] Respond to every comment within 1 hour
- [ ] Monitor metrics and server health
- [ ] Engage with upvoters

### Post-Launch
- [ ] Thank you post to supporters
- [ ] Collect testimonials from new users
- [ ] Analyze traffic and conversion
- [ ] Plan improvements based on feedback

---

## Key Metrics to Track

- Upvotes
- Comments
- Website visits (from PH referrer)
- Sign-ups
- Free to Pro conversions
- Feature requests and feedback
