# LKY Timebook — Google Apps Script Setup Guide

Everything lives inside one Google Sheet in your existing Google Workspace.
No external servers, no monthly fees beyond your existing Workspace plan.

---

## Step 1 — Create the Google Sheet

1. Open **Google Drive** (drive.google.com)
2. Navigate to your **LKY** folder
3. Click **New → Google Sheets → Blank spreadsheet**
4. Rename it: **LKY Ticket Log**

---

## Step 2 — Open Apps Script

1. Inside the new sheet, click the menu: **Extensions → Apps Script**
2. A new tab opens with the Apps Script editor
3. At the top, rename the project from "Untitled project" to **LKY Timebook**

---

## Step 3 — Paste the Code Files

You will create **3 files** in the Apps Script editor.

### File 1: Code.gs (already exists — replace it)
1. Click on **Code.gs** in the left file list
2. Select all the existing code (Ctrl+A) and delete it
3. Open `apps-script/Code.gs` from your computer and copy its entire contents
4. Paste into the editor

### File 2: Index.html (new file)
1. Click the **+** button next to "Files" in the left panel → choose **HTML**
2. Name it exactly: `Index` (no .html — Apps Script adds that automatically)
3. Select all and delete the default content
4. Open `apps-script/Index.html` from your computer, copy all, and paste

### File 3: Payroll.html (new file)
1. Click **+** → **HTML** again
2. Name it exactly: `Payroll`
3. Delete default content, copy from `apps-script/Payroll.html`, paste

---

## Step 4 — Save Everything

Press **Ctrl+S** (or Cmd+S on Mac) — or click the floppy disk icon.
All three files must show no unsaved-changes indicator.

---

## Step 5 — Deploy as Web App

1. Click the blue **Deploy** button (top right) → **New deployment**
2. Click the gear icon ⚙ next to "Select type" → choose **Web app**
3. Fill in the settings:
   - **Description:** LKY Timebook v1
   - **Execute as:** Me *(your Google account — this is what saves data to your Sheet)*
   - **Who has access:** Anyone
     *(No Google login required on the tablets. The long unique URL acts as
     the access key — only people you give the URL to can reach the app.)*
4. Click **Deploy**
5. Click **Authorize access** and log in with your Google Workspace account
6. After authorizing, you'll see a **Web app URL** — copy it

> ⚠️ If you see a security warning during authorization, click
> "Advanced" → "Go to LKY Timebook (unsafe)" — this is normal for
> first-time internal apps and only appears for **you** (the account owner)
> during the one-time setup. Technicians on tablets will never see this.

---

## URL Security

The web app URL contains a unique 50+ character deployment ID that cannot
be guessed. Treat it like a password:

- ✅ Share it with technicians via text or a shared note
- ✅ Bookmark it or add it to tablet home screens
- ❌ Do not post it publicly (social media, public websites, etc.)
- If the URL is ever compromised: Deploy → Manage deployments →
  create a **New deployment** — old URL stops working, new one issued instantly.

---

## Step 6 — Share the URL with Technicians

The Web App URL is the timebook. It works in any browser on any device.

**Recommended setup for tablets:**

### iPad
1. Open Safari and navigate to the URL
2. Tap the Share button (box with arrow) → **Add to Home Screen**
3. Name it "LKY Timebook" → tap Add
4. It will appear as an app icon on the iPad home screen

### Android Tablet
1. Open Chrome and navigate to the URL
2. Tap the three-dot menu → **Add to Home screen**
3. Name it "LKY Timebook" → tap Add

---

## Step 7 — Access the Payroll Manager (Manager Only)

The Payroll Manager is at the same URL with `?page=payroll` added to the end:

```
https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?page=payroll
```

Bookmark this separately for your manager. It should **not** be shared with technicians.

---

## How the Ticket Log Sheet Works

When a technician saves a ticket, rows are automatically appended to the
**"Ticket Log"** sheet tab (created automatically on first save).

Each row = one line item from a ticket. Multiple rows share the same **Ticket ID**
when they belong to the same ticket.

**Do not edit the Ticket Log sheet manually** — it is the database.
You can read it, filter it, and export it, but do not add or delete rows by hand.

---

## Generating a Payroll Report

1. Open the Payroll Manager URL
2. Click one of the **quick date buttons** to select a bi-weekly pay period,
   or manually enter Start and End dates
3. Click **▶ Generate Report**
4. A new sheet tab is created in the same workbook named:
   `Tips YYYY-MM-DD to YYYY-MM-DD`
5. Open Google Sheets to review — columns show:
   - Technician name
   - Total client hours (for that pay period)
   - Total tips earned (their share of all service fees)
6. Enter tip amounts into ADP as a separate tip/bonus line for each technician

---

## Tip Calculation Rules

- **Hourly tasks** (Lice Treatment, Emergency Lice Treatment):
  Tips distributed proportionally by hours worked on the ticket
- **Flat-fee tasks** (Lice Check, Emergency Lice Check):
  Count as **0.25 hours**; the performing tech receives 100% of
  that line item's share of the service fee
- Service fee goes **100% to technicians** — company keeps none

---

## Setting the PINs (Required After Deployment)

PINs are stored on Google's servers inside your script — never in the page
HTML. They cannot be seen by anyone inspecting the page source.

**Set the tech PIN (for all technician tablets):**
1. In the Apps Script editor, open `Code.gs`
2. Find `SETUP_TechPin()` and replace `'YOUR_PIN_HERE'` with your chosen PIN
3. Select **SETUP_TechPin** from the function dropdown at the top
4. Click **▶ Run** — done

**Set the manager PIN (for payroll page):**
- Same steps using `SETUP_ManagerPin()` — replace `'YOUR_PIN_HERE'` with your manager PIN

**To change a PIN later:**
- Edit the value in the respective SETUP function and run it again
- Takes effect immediately — no redeployment needed
- Tablets are prompted for the new PIN on their next entry

**PIN behavior:**
- ✅ Verified server-side — not in the page HTML
- ✅ Remembered for the browser session (techs don't re-enter between tickets)
- ✅ Prompts again if the browser tab is closed and reopened
- ✅ Tech PIN and Manager PIN are separate — different levels of access

---

## Re-Deploying After Code Changes

If this file is ever updated with new code:
1. Open Apps Script → paste updated file(s)
2. Click **Deploy → Manage deployments**
3. Click the pencil ✏ edit icon on the existing deployment
4. Change version from "New version" dropdown → click **Deploy**
5. The URL stays the same — technicians don't need to update anything

---

## Files in This Folder

| File | Purpose |
|------|---------|
| `Code.gs` | Server-side logic: save tickets, load tickets, generate payroll |
| `Index.html` | Technician timebook UI |
| `Payroll.html` | Manager payroll report UI |
| `SETUP.md` | This guide |
