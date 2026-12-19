"""Generates the README diagrams as standalone SVGs (render on GitHub in light and dark mode)."""
import os, sys
from html import escape

OUT = sys.argv[1]
FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
RAMPS = {
    "gray":   ("#F3F3F1", "#8A8A85", "#2C2C2A", "#5E5E5A"),
    "purple": ("#EEEDFE", "#534AB7", "#26215C", "#534AB7"),
    "teal":   ("#E1F5EE", "#0F6E56", "#04342C", "#0F6E56"),
    "white":  ("#FFFFFF", "#C9C9C4", "#2C2C2A", "#6B6B66"),
}

def head(w, h, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">'
            f'<title>{escape(title)}</title>'
            '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            '<path d="M1 1 L9 5 L1 9" fill="none" stroke="#6B6B66" stroke-width="1.6" stroke-linecap="round"/></marker></defs>'
            f'<rect width="{w}" height="{h}" rx="14" fill="#FFFFFF"/>'
            f'<g font-family="{FONT}">')

def text(x, y, s, size=14, weight=400, color="#2C2C2A", anchor="middle"):
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{color}" '
            f'text-anchor="{anchor}" dominant-baseline="central">{escape(s)}</text>')

def box(x, y, w, h, ramp, title, lines=(), title_size=15):
    fill, stroke, tcol, scol = RAMPS[ramp]
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="1"/>']
    if lines:
        total = 22 + 20 * len(lines)
        ty = y + (h - total) / 2 + 10
        out.append(text(x + w / 2, ty, title, title_size, 600, tcol))
        for i, l in enumerate(lines):
            out.append(text(x + w / 2, ty + 24 + 20 * i, l, 13, 400, scol))
    else:
        out.append(text(x + w / 2, y + h / 2, title, title_size, 600, tcol))
    return "".join(out)

def arrow(pts, both=False, dashed=False):
    d = "M" + " L".join(f"{x} {y}" for x, y in pts)
    extra = ' marker-start="url(#a)"' if both else ""
    dash = ' stroke-dasharray="5 4"' if dashed else ""
    return f'<path d="{d}" fill="none" stroke="#6B6B66" stroke-width="1.4"{dash} marker-end="url(#a)"{extra}/>'

def legend(x, y):
    items = [("gray", "People"), ("purple", "Apps Script"), ("teal", "Claude API"), ("white", "Data at each step")]
    out, cx = [], x
    for ramp, label in items:
        fill, stroke, *_ = RAMPS[ramp]
        out.append(f'<rect x="{cx}" y="{y-7}" width="14" height="14" rx="3" fill="{fill}" stroke="{stroke}"/>')
        out.append(text(cx + 20, y, label, 12, 400, "#5E5E5A", "start"))
        cx += 40 + len(label) * 7
    return "".join(out)

def save(name, svg):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(svg + "</g></svg>\n")

# ---------- 1. Architecture ----------
w, h = 900, 480
s = head(w, h, "GRC Automation Hub architecture")
s += text(w / 2, 32, "GRC Automation Hub — architecture", 18, 600)
s += box(30, 80, 240, 150, "gray", "Google Drive", ["Evidence folder per control", "Policies folder", "Owners upload here"])
s += box(330, 64, 240, 182, "purple", "Google Apps Script", ["Daily evidence scan", "Evidence review requests", "Owner reminders", "Questionnaire drafting", "Scheduled triggers"])
s += box(630, 80, 240, 150, "teal", "Claude API", ["Reviews evidence files", "Drafts questionnaire answers", "Returns structured JSON"])
s += box(150, 320, 300, 130, "white", "Google Sheet (dashboard)", ["Controls · Evidence Log", "Questionnaire · Answer Library", "Status colors, Claude notes"])
s += box(520, 320, 240, 130, "white", "Gmail", ["Weekly digest per owner", "Overdue / due soon / missing"])
s += arrow([(272, 155), (328, 155)], both=True)
s += arrow([(572, 155), (628, 155)], both=True)
s += arrow([(400, 248), (400, 318)], both=True)
s += arrow([(520, 248), (600, 318)])
save("architecture.svg", s)

# ---------- 2/3. Flows ----------
def flow(name, title, steps):
    rows = len(steps)
    w, top, rh, gap = 900, 70, 64, 34
    h = top + rows * rh + (rows - 1) * gap + 70
    s = head(w, h, title) + text(w / 2, 34, title, 18, 600)
    for i, (ramp, t, sub, dt, dsub) in enumerate(steps):
        y = top + i * (rh + gap)
        s += box(60, y, 400, rh, ramp, t, [sub])
        s += f'<line x1="462" y1="{y+rh/2}" x2="518" y2="{y+rh/2}" stroke="#A3A39E" stroke-dasharray="4 4"/>'
        s += box(520, y, 320, rh, "white", dt, [dsub])
        if i < rows - 1:
            s += arrow([(260, y + rh + 2), (260, y + rh + gap - 2)])
    s += legend(60, h - 30)
    save(name, s)

flow("evidence-flow.svg", "Evidence workflow", [
    ("gray", "Owner uploads evidence", "Into the control's Drive folder", "Evidence file", "PDF, screenshot, Google Doc or Sheet"),
    ("purple", "Daily scan · 6am", "Date math against control frequency", "Status per control", "Current · Due soon · Overdue · Missing · No access"),
    ("teal", "Claude review · 7am", "Receives file + control requirement", "Claude returns", "Verdict, period covered, gaps"),
    ("purple", "Results written to the Sheet", "Controls tab + Evidence Log", "Dashboard", "Status, latest file, Claude notes"),
    ("purple", "Monday reminders · 8am", "One digest email per owner", "Reminder email", "Control, status, what's needed, folder link"),
])
flow("questionnaire-flow.svg", "Questionnaire workflow", [
    ("gray", "Paste questions into the Sheet", "Run: Draft questionnaire answers", "Questionnaire tab", "One question per row"),
    ("purple", "Script builds the knowledge pack", "Answer Library + Policies folder", "Context sent to Claude", "Approved answers, policy text (cached)"),
    ("teal", "Claude drafts each answer", "Only from the knowledge pack", "Claude returns", "Answer, confidence, sources, follow-up"),
    ("gray", "Human review", "Approve, edit, or close the gap", "Review columns", "Review status, final answer"),
    ("purple", "Save approved answers", "Feeds the next questionnaire", "Answer Library row", "Question, answer, source, approver, date"),
])

# ---------- 4. Example dashboard ----------
cols = [("Control ID", 90), ("Control", 230), ("ISO 27001", 110), ("SOC 2", 100), ("Status", 105), ("Days until due", 115), ("Claude review", 400)]
rows = [
    ("AC-01", "User access review", "A.5.18", "CC6.2, CC6.3", "Overdue", "-12", "Partial: covers 3 of 4 in-scope systems; no reviewer sign-off"),
    ("AC-02", "Multi-factor authentication", "A.8.5", "CC6.1", "Current", "141", "Sufficient: IdP policy shows MFA enforced for all users"),
    ("HR-01", "Security awareness training", "A.6.3", "CC2.2", "Due Soon", "9", "Sufficient: LMS report, 98% completion, period stated"),
    ("VM-01", "Vulnerability scanning", "A.8.8", "CC7.1", "Current", "63", "Partial: scan report present; no remediation tracking"),
    ("CM-01", "Change management", "A.8.32", "CC8.1", "Missing", "", ""),
    ("TP-01", "Vendor risk management", "A.5.19–A.5.22", "CC9.2", "No Access", "", "Script account cannot open this folder"),
]
status_col = {"Current": ("#E3F4E8", "#1E6B3A"), "Due Soon": ("#FCF1D6", "#7A5208"), "Overdue": ("#FBE4E4", "#8E2222"),
              "Missing": ("#ECECEA", "#4A4A46"), "No Access": ("#EAE5FB", "#4A3A9E")}
W = sum(c[1] for c in cols) + 40
rh, top = 38, 74
H = top + rh * (len(rows) + 1) + 50
s = head(W, H, "Example Controls tab")
s += text(20, 34, "Controls tab — example data", 18, 600, anchor="start")
x = 20
s += f'<rect x="20" y="{top}" width="{W-40}" height="{rh}" fill="#1F2937"/>'
for name, cw in cols:
    s += text(x + 10, top + rh / 2, name, 13, 600, "#FFFFFF", "start"); x += cw
for i, r in enumerate(rows):
    y = top + rh * (i + 1)
    s += f'<rect x="20" y="{y}" width="{W-40}" height="{rh}" fill="{"#FAFAF8" if i % 2 else "#FFFFFF"}" stroke="#E4E4E0" stroke-width="0.6"/>'
    x = 20
    for j, (name, cw) in enumerate(cols):
        v = r[j]
        if name == "Status":
            bg, fg = status_col[v]
            s += f'<rect x="{x+6}" y="{y+8}" width="{cw-14}" height="{rh-16}" rx="11" fill="{bg}"/>'
            s += text(x + cw / 2 - 1, y + rh / 2, v, 12, 600, fg)
        else:
            s += text(x + 10, y + rh / 2, v, 12.5, 400, "#2C2C2A", "start")
        x += cw
s += text(20, H - 22, "Illustrative data. Columns trimmed for display; the full tab also shows PCI DSS, HIPAA, owner, evidence links and scan dates.", 12, 400, "#6B6B66", "start")
save("controls-dashboard.svg", s)
print("ok")
