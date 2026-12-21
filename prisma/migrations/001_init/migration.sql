CREATE TABLE "Service" (
  "id" INTEGER NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Provider" (
  "id" INTEGER NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "monthly" INTEGER NOT NULL DEFAULT 10,
  "remaining" INTEGER NOT NULL DEFAULT 10,
  "renewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("remaining" BETWEEN 0 AND "monthly" AND "monthly" = 10)
);

CREATE TABLE "Offer" (
  "providerId" INTEGER NOT NULL,
  "serviceId" INTEGER NOT NULL,
  "mandatory" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON UPDATE CASCADE,
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON UPDATE CASCADE,
  PRIMARY KEY ("providerId", "serviceId")
);
CREATE INDEX "Offer_serviceId_idx" ON "Offer"("serviceId");

CREATE TABLE "Rotation" (
  "serviceId" INTEGER NOT NULL PRIMARY KEY,
  "cursor" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON UPDATE CASCADE
);

CREATE TABLE "Lead" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "mobile" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "serviceId" INTEGER NOT NULL,
  "description" TEXT NOT NULL,
  "reason" TEXT,
  "allocatedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON UPDATE CASCADE,
  UNIQUE ("mobile", "serviceId")
);
CREATE INDEX "Lead_allocatedAt_createdAt_idx" ON "Lead"("allocatedAt", "createdAt");

CREATE TABLE "Assignment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "leadId" TEXT NOT NULL,
  "providerId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON UPDATE CASCADE,
  FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON UPDATE CASCADE,
  UNIQUE ("leadId", "providerId")
);
CREATE INDEX "Assignment_providerId_createdAt_idx" ON "Assignment"("providerId", "createdAt");

CREATE TABLE "Notice" (
  "assignmentId" TEXT NOT NULL PRIMARY KEY,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT,
  "sentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("assignmentId") REFERENCES "Assignment"("id") ON UPDATE CASCADE
);
CREATE INDEX "Notice_sentAt_idx" ON "Notice"("sentAt");

CREATE TABLE "Payment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "providerId" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON UPDATE CASCADE,
  CHECK ("status" IN ('pending','success','failed'))
);
CREATE INDEX "Payment_providerId_createdAt_idx" ON "Payment"("providerId", "createdAt");

CREATE TABLE "PaymentEvent" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "paymentId" TEXT NOT NULL,
  "outcome" TEXT NOT NULL,
  "applied" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON UPDATE CASCADE
);
CREATE INDEX "PaymentEvent_paymentId_idx" ON "PaymentEvent"("paymentId");

