import { db } from "@workspace/db";
import { claimsTable, policyChunksTable } from "@workspace/db";

const SAMPLE_CLAIMS = [
  {
    patientName: "Maria Johnson",
    claimNumber: "CLM-2024-001",
    denialReason: "Service not medically necessary",
    serviceDate: "2024-01-15",
    procedureCode: "27447",
    diagnosisCode: "M17.11",
    providerName: "Orthopedic Specialists Group",
    insurerName: "BlueCross BlueShield",
    amountBilled: 32000,
    rawDenialText: "Claim denied: Total knee replacement procedure 27447 deemed not medically necessary. Conservative treatment options including physical therapy and anti-inflammatory medications have not been exhausted. Patient must complete at least 6 months of conservative therapy before surgical intervention will be covered. Documentation submitted does not demonstrate failure of conservative management.",
    status: "pending",
  },
  {
    patientName: "Robert Chen",
    claimNumber: "CLM-2024-002",
    denialReason: "Prior authorization not obtained",
    serviceDate: "2024-02-03",
    procedureCode: "70553",
    diagnosisCode: "G35",
    providerName: "Advanced Imaging Center",
    insurerName: "Aetna Health",
    amountBilled: 4200,
    rawDenialText: "Claim denied: MRI Brain with and without contrast (CPT 70553) requires prior authorization per plan benefits. Services were rendered without obtaining required pre-certification. Retroactive authorization is not available for this service type. Patient and provider were notified of prior authorization requirements at time of enrollment.",
    status: "pending",
  },
  {
    patientName: "Sarah Thompson",
    claimNumber: "CLM-2024-003",
    denialReason: "Out-of-network provider",
    serviceDate: "2024-02-20",
    procedureCode: "99213",
    diagnosisCode: "J45.20",
    providerName: "Downtown Medical Associates",
    insurerName: "UnitedHealthcare",
    amountBilled: 280,
    rawDenialText: "Claim denied: Provider Downtown Medical Associates is not contracted with UnitedHealthcare network. Patient selected out-of-network provider without referral or emergency justification. Out-of-network benefits apply a higher deductible and copayment. Patient responsibility: $280. Refer to Summary of Benefits for out-of-network cost sharing details.",
    status: "pending",
  },
  {
    patientName: "James Williams",
    claimNumber: "CLM-2024-004",
    denialReason: "Experimental or investigational procedure",
    serviceDate: "2024-03-01",
    procedureCode: "0075T",
    diagnosisCode: "I63.9",
    providerName: "University Medical Center",
    insurerName: "Cigna",
    amountBilled: 18500,
    rawDenialText: "Claim denied: Transcatheter implantation of intracranial arteriovenous malformation (AVM) occlusion device (CPT 0075T) is classified as experimental/investigational under Cigna's coverage policy. Insufficient peer-reviewed evidence exists to establish clinical effectiveness and safety for routine clinical practice. Coverage may be considered through the clinical trials benefit if patient is enrolled in an approved research protocol.",
    status: "pending",
  },
  {
    patientName: "Linda Garcia",
    claimNumber: "CLM-2024-005",
    denialReason: "Timely filing limit exceeded",
    serviceDate: "2023-06-10",
    procedureCode: "99285",
    diagnosisCode: "S72.001A",
    providerName: "City Emergency Room",
    insurerName: "Humana",
    amountBilled: 2800,
    rawDenialText: "Claim denied: Services rendered on 06/10/2023 were submitted on 03/15/2024, exceeding the 180-day timely filing limit outlined in the member agreement. Claims must be submitted within 180 days of the date of service. Timely filing exceptions may be considered with documented proof of timely submission such as EOB from another payer, or evidence of a billing system error.",
    status: "pending",
  },
  {
    patientName: "David Park",
    claimNumber: "CLM-2024-006",
    denialReason: "Duplicate claim submission",
    serviceDate: "2024-01-28",
    procedureCode: "93000",
    diagnosisCode: "I10",
    providerName: "Cardiology Associates",
    insurerName: "Kaiser Permanente",
    amountBilled: 180,
    rawDenialText: "Claim denied: This appears to be a duplicate of claim #KP-2024-18847 processed on 02/05/2024. The original claim was paid at the contracted rate. If this is a separate service or there are differences in date of service, procedure, or diagnosis, please resubmit with documentation clarifying the distinction from the previously paid claim.",
    status: "pending",
  },
  {
    patientName: "Angela Martinez",
    claimNumber: "CLM-2024-007",
    denialReason: "Coverage exclusion - cosmetic procedure",
    serviceDate: "2024-02-14",
    procedureCode: "19318",
    diagnosisCode: "N65.1",
    providerName: "Plastic Surgery Center",
    insurerName: "Anthem BCBS",
    amountBilled: 12000,
    rawDenialText: "Claim denied: Reduction mammaplasty (CPT 19318) submitted with diagnosis of symptomatic macromastia. Per Anthem BCBS Medical Policy MP-SUR-034, this procedure requires documentation of: (1) BMI documentation, (2) minimum of 500g tissue removal per breast, (3) at least 6 months of conservative treatment including physical therapy, documentation of cervical/thoracic spine symptoms, and dermatological conditions. Submitted documentation does not meet all required criteria.",
    status: "pending",
  },
];

const SAMPLE_POLICIES = [
  {
    policyId: "POL-MN-001",
    policyName: "Medical Necessity Guidelines",
    category: "Medical Necessity",
    chunkText: "Services must be medically necessary, meaning they are clinically appropriate in terms of type, frequency, extent, site and duration, and considered effective for the illness, injury or disease. Services are not medically necessary when they are experimental, investigational, primarily for the convenience of the patient or physician, or not appropriate based on nationally recognized evidence-based clinical practice guidelines.",
  },
  {
    policyId: "POL-MN-002",
    policyName: "Medical Necessity Guidelines - Surgical Procedures",
    category: "Medical Necessity",
    chunkText: "Surgical procedures require documentation that conservative treatment options have been exhausted or are contraindicated. For orthopedic procedures, a minimum of 3-6 months of conservative management (physical therapy, medications, lifestyle modifications) must be documented prior to surgical authorization. Emergency procedures are exempt from prior conservative treatment requirements.",
  },
  {
    policyId: "POL-PA-001",
    policyName: "Prior Authorization Requirements",
    category: "Prior Authorization",
    chunkText: "The following services require prior authorization before they are performed: (1) Inpatient hospital admissions, (2) Outpatient surgical procedures, (3) High-cost imaging (MRI, CT, PET), (4) Specialty medications, (5) Durable medical equipment over $500, (6) Home health services. Failure to obtain prior authorization may result in denial of benefits. Emergency services are exempt.",
  },
  {
    policyId: "POL-PA-002",
    policyName: "Retroactive Authorization Policy",
    category: "Prior Authorization",
    chunkText: "Retroactive authorization requests may be considered for services provided without prior authorization in the following circumstances: (1) Medical emergency where delay would have endangered patient health, (2) Services provided in an out-of-area emergency, (3) Provider documentation of urgent clinical need. Retroactive authorization requests must be submitted within 30 days of service with supporting clinical documentation.",
  },
  {
    policyId: "POL-OON-001",
    policyName: "Out-of-Network Benefits",
    category: "Network Coverage",
    chunkText: "Members who receive services from out-of-network providers are responsible for the difference between billed charges and the plan's allowed amount, plus applicable cost-sharing. Out-of-network benefits apply when: (1) No in-network provider is available within 50 miles, (2) Specialty services unavailable in-network, (3) Continuity of care during network transitions. Members must obtain a gap exception for planned out-of-network services.",
  },
  {
    policyId: "POL-EI-001",
    policyName: "Experimental and Investigational Services",
    category: "Coverage Exclusions",
    chunkText: "Services are considered experimental or investigational when: (1) FDA approval has not been granted for the specific indication, (2) The service is subject to an ongoing clinical trial, (3) Insufficient peer-reviewed clinical evidence supports safety and effectiveness, (4) Not yet accepted by qualified medical professionals as standard of care. Clinical trial benefits may cover these services when enrolled in an approved study.",
  },
  {
    policyId: "POL-TF-001",
    policyName: "Timely Filing Requirements",
    category: "Administrative",
    chunkText: "Claims must be submitted within 180 days of the date of service for in-network providers, and within 365 days for coordination of benefits claims. Timely filing exceptions are granted for: (1) Administrative errors documented by provider, (2) Coordination of benefits delay from primary payer, (3) Enrollment processing delays, (4) Natural disasters or declared emergencies. Exception requests must include proof of timely attempted submission.",
  },
  {
    policyId: "POL-AP-001",
    policyName: "Appeals Process",
    category: "Appeals",
    chunkText: "Members have the right to appeal coverage denials within 180 days of receiving the Explanation of Benefits. Appeal levels: (1) First-level internal appeal - reviewed by clinical staff not involved in original decision, decision within 30 days for non-urgent, 72 hours for urgent, (2) Second-level internal appeal, (3) External independent review by state-certified organization. Submit appeals with additional clinical documentation supporting medical necessity.",
  },
  {
    policyId: "POL-COB-001",
    policyName: "Coordination of Benefits",
    category: "Coordination of Benefits",
    chunkText: "When a member is covered by more than one health plan, coordination of benefits (COB) determines which plan pays first (primary) and which pays second (secondary). The primary plan pays first up to its coverage limits. The secondary plan may pay remaining costs up to the member's out-of-pocket maximum. Members must disclose all other coverage. Failure to disclose may result in recovery of overpayments.",
  },
  {
    policyId: "POL-CE-001",
    policyName: "Coverage Exclusions - Cosmetic and Elective Procedures",
    category: "Coverage Exclusions",
    chunkText: "Cosmetic procedures primarily for aesthetic improvement are not covered. However, reconstructive surgery is covered when it is: (1) To correct a condition resulting from accidental injury, (2) Following mastectomy, (3) To correct a birth defect, (4) Functionally necessary. Reduction mammaplasty requires documented functional impairment including chronic pain, nerve damage, or skin conditions, with minimum tissue removal thresholds met.",
  },
];

export async function loadSampleData(): Promise<{ claimsLoaded: number }> {
  const existing = await db.select().from(policyChunksTable).limit(1);
  if (existing.length === 0) {
    await db.insert(policyChunksTable).values(SAMPLE_POLICIES);
  }

  let claimsLoaded = 0;
  for (const claim of SAMPLE_CLAIMS) {
    try {
      await db.insert(claimsTable).values(claim);
      claimsLoaded++;
    } catch {
      // Skip duplicates
    }
  }

  return { claimsLoaded };
}
