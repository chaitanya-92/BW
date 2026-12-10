from io import BytesIO
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

def make_report(answers, result, version):
    buffer=BytesIO()
    doc=SimpleDocTemplate(buffer,pagesize=A4,leftMargin=42,rightMargin=42,topMargin=42,bottomMargin=42,title="Borrower's Copilot Assessment")
    styles=getSampleStyleSheet()
    styles["Title"].textColor=colors.HexColor("#2D705A")
    story=[]
    def p(text,style="BodyText"):
        story.append(Paragraph(escape(str(text)),styles[style]))
    def money(x): return "INR {:,.2f}".format(x)
    def table(rows,widths):
        t=Table(rows,colWidths=widths,repeatRows=1)
        t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#2D705A")),("TEXTCOLOR",(0,0),(-1,0),colors.white),("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.white,colors.HexColor("#EEF2ED")]),("BOTTOMPADDING",(0,0),(-1,-1),7),("TOPPADDING",(0,0),(-1,-1),7),("VALIGN",(0,0),(-1,-1),"TOP")]))
        story.extend([t,Spacer(1,10)])
    p("Borrower's Copilot","Title")
    p("Borrowing assessment | Rule version "+str(version))
    p(result["verdict"]+" | Confidence: "+result["confidence"],"Heading1")
    p(result["reason"])
    p("Borrower profile","Heading2")
    table([["Input","Value"],["Requested amount",money(answers["amount"])],["Tenure",str(answers["tenure"])+" months"],["Employment",answers["employment"]],["Normalized income",money(result["normalizedIncome"])],["Existing EMIs",money(answers["emi"])],["Essential expenses",money(answers["expenses"])]],[230,280])
    from .intelligence import readiness, questions_for_lender
    health=readiness(answers,result)
    p("Financial readiness index","Heading2")
    p(str(health["score"])+"/100 | Input coverage "+str(health["coverage"])+"% | "+health["label"])
    p(health["disclaimer"])
    p("Affordability and cost","Heading2")
    table([["Metric","Indicative value"],["Borrower-safe amount",money(result["safeAmount"])],["Lender-side estimate",money(result["lenderAmount"])],["Requested EMI",money(result["requestedEmi"])],["Safe EMI ceiling",money(result["safeEmi"])],["Rate band","%s - %s%%"%tuple(result["rateBand"])],["APR band ("+str(result.get("processingFeePercent",1))+"% fee)","%s - %s%%"%tuple(result["aprBand"])],["Current FOIR",str(result.get("currentFoir",round(answers["emi"]/result["normalizedIncome"]*100,2)))+"%"],["Proposed FOIR",str(result["foir"])+"%"]],[230,280])
    p("Stress test and tenure alternatives","Heading2")
    p(str(result.get("assumptions",{}).get("incomeDrop",15))+"% income reduction: "+money(result["stressIncomeSafeEmi"])+" safe EMI. "+str(result.get("assumptions",{}).get("rateRise",2))+" percentage point rate rise: "+money(result["stressRateEmi"])+" EMI.")
    table([["Months","EMI","Interest","Safe amount"]]+[[str(t["months"]),money(t["emi"]),money(t["interest"]),money(t["safeAmount"])] for t in result["tenures"]],[55,145,150,160])
    p("Negotiation card","Heading2")
    for line in questions_for_lender(answers,result): p("- "+line)
    p(result["disclaimer"])
    def footer(canvas,document):
        canvas.setFont("Helvetica",9)
        canvas.setFillColor(colors.HexColor("#61736B"))
        canvas.drawString(42,22,"Educational decision support | Not a loan approval")
        canvas.drawRightString(A4[0]-42,22,str(document.page))
    doc.build(story,onFirstPage=footer,onLaterPages=footer)
    return buffer.getvalue()
