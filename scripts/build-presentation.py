"""Build the final MCA presentation from actual, fictional-data CI screenshots."""
from pathlib import Path
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from PIL import Image

ROOT = Path("release-evidence")
prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BG = "F0F4EF"
GREEN = "2D705A"
INK = "1B2F28"
MUTED = "52665C"
BORDER = "D0DFD4"

def rgb(h): return RGBColor.from_string(h)

def rect(s,x,y,w,h,fill="FFFFFF",border=None):
    a=s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    a.fill.solid(); a.fill.fore_color.rgb=rgb(fill)
    a.line.fill.background() if not border else None
    if border: a.line.color.rgb=rgb(border)
    return a

def text(s,x,y,w,h,value,size=20,color=INK,bold=False):
    box=s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf=box.text_frame; tf.word_wrap=True
    tf.margin_left=tf.margin_right=Inches(.03)
    tf.margin_top=tf.margin_bottom=Inches(.02)
    p=tf.paragraphs[0]; p.text=value; p.font.name="Aptos"; p.font.size=Pt(size)
    p.font.bold=bold; p.font.color.rgb=rgb(color)
    return box

def slide(kicker,title,subtitle=""):
    s=prs.slides.add_slide(prs.slide_layouts[6])
    s.background.fill.solid(); s.background.fill.fore_color.rgb=rgb(BG)
    text(s,.55,.25,12,.26,kicker.upper(),11,GREEN,True)
    text(s,.55,.65,12.2,.65,title,30,INK,True)
    if subtitle: text(s,.57,1.34,12.2,.49,subtitle,15,MUTED)
    text(s,.55,7.15,11,.25,"BORROWER'S COPILOT  /  MCA I  /  PIBM  /  "+os.environ.get("GITHUB_SHA","local")[:8],10,MUTED)
    text(s,12.17,7.12,.6,.3,str(len(prs.slides)).zfill(2),11,GREEN,True)
    return s

def cards(kicker,title,subtitle,items):
    s=slide(kicker,title,subtitle)
    cols=3 if len(items)>=5 or len(items)==3 else 2
    rows=(len(items)+cols-1)//cols
    w=(12.2-(cols-1)*.16)/cols
    h=min(4.6,(4.96-(rows-1)*.15)/rows)
    for i,(a,b) in enumerate(items):
        x=.56+(i%cols)*(w+.16); y=1.94+(i//cols)*(h+.15)
        rect(s,x,y,w,h,border=BORDER)
        text(s,x+.19,y+.18,w-.38,.5,a,18,GREEN,True)
        text(s,x+.19,y+.79,w-.38,h-.91,b,15,INK)
    return s

def picture(s,path,x,y,w,h):
    if not path.is_file(): raise FileNotFoundError(path)
    with Image.open(path) as im: iw,ih=im.size
    scale=min(w/iw,h/ih)
    sw,sh=iw*scale,ih*scale
    s.shapes.add_picture(str(path), Inches(x+(w-sw)/2), Inches(y+(h-sh)/2), Inches(sw), Inches(sh))

def evidence(title,subtitle,filename,notes):
    s=slide("System screens",title,subtitle)
    rect(s,.56,1.91,8.68,5.03,border=BORDER)
    picture(s,ROOT/(filename+".png"),.67,2.02,8.46,4.81)
    rect(s,9.42,1.91,3.34,5.03,border=BORDER)
    text(s,9.63,2.13,2.93,.5,"Demonstration",19,GREEN,True)
    text(s,9.63,2.8,2.93,3.75,notes,17,INK)
    return s

s=slide("MCA I / Mini Project","Borrower's Copilot","A borrower-first loan self-assessment and financial decision-support platform")
rect(s,.56,2.02,12.2,4.7,"FFFFFF",BORDER)
text(s,.9,2.55,11.6,.8,"Chaitanya Gajanan Shinde",28,GREEN,True)
text(s,.9,3.47,11.6,2.6,"Guide: Prof. Rupali Deshpande\nPratibha Institute of Business Management, Chinchwad, Pune\nMCA 2026–2028\nFinal mini project presentation",22,INK)

cards("01 / Problem","Eligibility is not affordability","Project objective: help a borrower understand repayment headroom and loan costs.",[("Information gap","Lender-side estimates and household affordability are different."),("Cost clarity","Rate, fees and tenure influence EMI and total repayment."),("Resilience","Model income and expense shocks before reviewing borrowing needs.")])
cards("02 / Architecture","Three-tier client–server system","All authoritative assessment calculations run on the backend.",[("Frontend","Next.js, React, TypeScript, Tailwind, DaisyUI and Motion."),("API proxy","Same-origin request forwarding; cookie-based JWT and CSRF."),("Backend","Python, Django REST Framework, validation and deterministic rule engine."),("Database","PostgreSQL with Django ORM; SQLite only for local convenience.")])
cards("03 / System flow","From assessment input to output","Guest assessments are temporary; authenticated borrowers can save and revisit records.",[("01 / Loan details","Purpose, requested amount, product and tenure."),("02 / Borrower profile","Age, employment and credit information."),("03 / Adaptive finances","Income branch, expenses, existing EMI, risk and reserves."),("04 / Review and calculate","Validate, normalize income, calculate ceilings, choose rate band and derive verdict."),("05 / Results","Readiness, confidence, stress scenarios and explanation."),("06 / Follow-up","Compare offers, download report and reopen history.")])
cards("04 / Database","Nine SRS entities","Relational models plus historical JSON snapshots.",[("User → BorrowerProfile","One user has at most one borrower profile."),("User → Assessment","One user can save many assessments."),("Assessment → AssessmentAnswer","Each answer references a QuestionDefinition."),("Assessment → AssessmentResult","One normalized result references a versioned RuleSet."),("Assessment → LenderOffer","Many saved lender comparisons per assessment."),("DemoPersona","Reusable fictional profiles for repeatable demos.")])
cards("05 / Rules","Transparent financial calculations","Illustrative project heuristics; not lender underwriting.",[("FOIR","Default safe / lender caps: salaried 40/55%, self-employed 35/50%, gig 30/40%."),("Safe EMI","Lower of adjusted FOIR headroom and cash-flow headroom after obligations and safety reserve."),("EMI and APR","Fixed-rate amortization and modeled cost including an upfront fee."),("Risk and confidence","Three-signal distress override; unknown credit is not treated as poor."),("Income and collateral","Documented monthly income, committed co-income and configured secured-loan routing."),("Versioning","Rules and stress assumptions are configurable; saved results retain original values.")])
for title,subtitle,filename,notes in [
    ("Landing page","Public overview and tool discovery.","01-landing","Start the walkthrough or open the borrowing workspace. Responsive Botanical Light design."),
    ("Borrower dashboard","System menus and overview.","02-dashboard","Access assessment, financial tools, records, settings and the readiness index."),
    ("Adaptive questionnaire","Input screens and validation.","03-assessment","Loan purpose, product, requested amount and tenure. Profile branches follow."),
    ("Decision and result","Actual financial output from the fictional CI borrower.","04-results","Verdict, indicative borrower-safe and lender-side amounts, rate band and EMI."),
    ("Financial readiness","Explainable educational index.","05-readiness","Weighted debt, expenses, proposed EMI and reserve indicators; missing data coverage."),
    ("Lender offer comparison","Actual offer comparison output.","06-offer","Compare the offered repayment cost with a modeled benchmark; save to history."),
    ("Stress simulation","Income, expenses and rate scenarios.","07-stress","Change assumptions; review baseline and scenario without modifying the saved assessment."),
    ("Multi-lender comparison","Comparable principal and term.","08-compare","Compare entered rate, fees, modeled APR, EMI and total cost for up to five lenders."),
    ("Reports and history","Persistent assessment outputs.","09-reports","Download a generated PDF using the saved assessment snapshot."),
    ("Repayment planner","Amortization, CSV export and prepayment.","10-calculator","Show principal, interest, balance and repayment impact of extra monthly payment."),
    ("Loan document analyzer","Local browser-only text extraction.","11-document","Fictional example. Confirm all extracted values; image-only OCR is not supported."),
    ("Negotiation assistant","Contextual lender questions.","12-negotiation","Use the generated checklist to review actual terms and fees."),
    ("Readiness roadmap","Illustrative planning milestones.","13-roadmap","Review progress and simulate changes. Checklist state is temporary."),
    ("Administration and rules","Staff-only rule parameter editor.","14-admin-rules","Edit FOIR caps, rate bands and thresholds; publish a new rule version."),
    ("Question management","Staff-only adaptive definitions.","15-admin-questions","Edit wording, help and optional visibility; required engine inputs are protected."),
    ("Demo profile management","Staff-only fictional personas.","16-admin-personas","Create, edit and deactivate validated demonstration profiles."),
]: evidence(title,subtitle,filename,notes)
cards("06 / Verification","Test plan and test cases","Run unit, API, production build, browser and database integration tests; record actual outcomes.",[("TC01 / Auth","Register, sign out, sign in. Check CSRF and protected account access."),("TC02 / Assessment","Use fictional profile; validate required fields and calculated result."),("TC03 / Financial rules","Check EMI, FOIR, income branches, distress and stress scenarios."),("TC04 / Persistence","Save and reopen assessment; compare and delete an offer."),("TC05 / Reports","Download PDF; verify document extraction and calculator outputs."),("TC06 / Staff","Protect admin routes; verify question/persona management and historical rule integrity.")])
cards("07 / Test procedure","Reproducible demonstration","This deck is generated only after the CI borrower and staff browser scenarios pass.",[("Environment","Node 22, Python 3.12, PostgreSQL 16 and Chromium."),("Setup","npm ci; npm run dev:postgres; create local staff user."),("Evidence","Screenshots and sample PDF captured by the current automated build using fictional data."),("Manual acceptance","Check actual Mac and mobile rendering; apply examiner-specific feedback.")])
cards("08 / Conclusion","A complete educational borrower workflow","No real lending or credit bureau integration.",[("Delivered","Adaptive inputs, deterministic rules, relational storage, simulations and report generation."),("Limitations","Unvalidated heuristics; no actual lender approval; no OCR; public deployment requires separate verification."),("Demonstration","Register → load persona → results → stress → compare offers → PDF → staff controls.")])
ROOT.mkdir(exist_ok=True)
prs.save(ROOT/"Borrowers_Copilot_Final_Presentation.pptx")
print("Created final presentation with",len(prs.slides),"slides.")
