import { WalletCards, Calculator, Scale, ChartNoAxesCombined, ClipboardList, History, ShieldCheck, Users } from "lucide-react";

export const features = [
  { icon: WalletCards, heading: "Affordability", text: "Separate a possible lender sanction from the amount your household can carry.", destination: "/assessment", label: "01 / SAFE CAPACITY", detail: "Safe EMI · Cash flow · FOIR", value: "40% / 55%" },
  { icon: Calculator, heading: "EMI and tenure", text: "Compare monthly repayment and total interest across different tenures.", destination: "/calculator", label: "02 / REPAYMENT", detail: "Illustrative monthly EMI", value: "₹9,964" },
  { icon: ChartNoAxesCombined, heading: "Stress testing", text: "Understand the impact of income reductions and rising interest rates.", destination: "/results", label: "03 / RESILIENCE", detail: "Sample income shock", value: "−20%" },
  { icon: Scale, heading: "Offer comparison", text: "Enter lender terms and prepare questions about pricing and fees.", destination: "/offers", label: "04 / NEGOTIATION", detail: "Rate · Tenure · Fee", value: "3 inputs" },
  { icon: Users, heading: "Demo personas", text: "Explore salaried, self-employed and variable-income borrower profiles.", destination: "/personas", label: "05 / SCENARIOS", detail: "Illustrative borrower types", value: "03" },
  { icon: History, heading: "Assessment history", text: "Review the planned workspace for saved and repeat assessments.", destination: "/history", label: "06 / HISTORY", detail: "Persistent storage pending", value: "History" },
];
export const tour = [
  {icon:ClipboardList,title:"Start your assessment",description:"Enter the loan purpose, requested amount and tenure.",destination:"/assessment",value:"01",detail:"Loan details"},
  {icon:Users,title:"Build your borrower profile",description:"Enter income, expenses, existing EMIs and relevant employment information.",destination:"/assessment",value:"02",detail:"Adaptive questions"},
  {icon:WalletCards,title:"Review affordability",description:"The planned result separates safe borrowing from lender-side capacity.",destination:"/results",value:"03",detail:"Safe vs lender"},
  {icon:Calculator,title:"Explore repayment",description:"Use the working local EMI calculator to compare rate and tenure.",destination:"/calculator",value:"04",detail:"EMI and interest"},
  {icon:Scale,title:"Review a lender offer",description:"Enter offered amount, interest rate, tenure and fee; benchmark comparison requires the backend.",destination:"/offers",value:"05",detail:"Offer calculator"},
  {icon:History,title:"Revisit your assessments",description:"The history and account interface previews show where saved records will appear.",destination:"/history",value:"06",detail:"History preview"},
  {icon:ShieldCheck,title:"Know the limitations",description:"Indicative estimates are not approvals. Persistent accounts and the authoritative decision engine are pending.",destination:"/dashboard",value:"07",detail:"Transparent assumptions"},
];
export const concepts=[
 {title:"Loan amount",short:"AMOUNT",detail:"The principal you request, before interest or fees.",practice:"Compare it with the amount you actually need.",angle:"-5deg",depth:.12},
 {title:"EMI",short:"REPAYMENT",detail:"The fixed monthly instalment for an amortizing loan.",practice:"Compare the EMI at different tenures.",angle:"4deg",depth:-.17},
 {title:"FOIR",short:"OBLIGATIONS",detail:"The share of monthly income used by fixed debt payments.",practice:"Include existing EMIs as well as the proposed payment.",angle:"6deg",depth:.19},
 {title:"Cash flow",short:"AFFORDABILITY",detail:"Money remaining after income, expenses and debt obligations are considered.",practice:"Leave room for necessary expenses and unforeseen costs.",angle:"-4deg",depth:-.1},
 {title:"APR & fees",short:"TOTAL COST",detail:"Annualized borrowing cost can include relevant fees as well as interest.",practice:"Ask for a complete fee and repayment breakdown.",angle:"3deg",depth:.14},
 {title:"Stress test",short:"UNCERTAINTY",detail:"An illustrative scenario showing the effect of a change in income or rates.",practice:"Compare repayment burden under adverse assumptions.",angle:"-6deg",depth:-.15},
];
export const glossary = [
 {word:"EMI",meaning:"Equated monthly instalment.",example:"A monthly repayment that includes principal and interest."},
 {word:"FOIR",meaning:"Fixed obligation to income ratio.",example:"Existing and proposed debt payments divided by monthly income."},
 {word:"APR",meaning:"Annualized borrowing cost, including relevant fees.",example:"Compare costs, not just the advertised interest rate."},
 {word:"Tenure",meaning:"The repayment period.",example:"A longer term can lower EMI but increase total interest."},
 {word:"Principal",meaning:"The original loan amount.",example:"Interest is calculated on the outstanding principal."},
 {word:"Collateral",meaning:"An asset pledged as security for a loan.",example:"A secured loan can place the asset at risk if repayments fail."},
 {word:"Cash flow",meaning:"Income remaining after expenses and obligations.",example:"A lender's eligibility figure is not a household budget."},
];
