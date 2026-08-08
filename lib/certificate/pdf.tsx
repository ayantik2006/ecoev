import { renderToBuffer, Document, Page, View, Text, Image, Svg, Circle, StyleSheet, Font } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { GRADE_COPY, type Grade } from "@/lib/grading";
import { formatInr } from "@/lib/utils";

const COLOR = {
  tealDark: "#014f5c",
  teal: "#028090",
  navy: "#13293d",
  slate: "#5b6b73",
  line: "#dce8e6",
  surface: "#f4f9f8",
  white: "#ffffff",
};

const GRADE_HEX: Record<Grade, string> = {
  A: "#02c39a",
  B: "#00a896",
  C: "#e8a33d",
  Scrap: "#5b6b73",
};

Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: COLOR.navy,
    padding: 0,
  },
  frame: {
    position: "absolute",
    top: 18,
    left: 18,
    right: 18,
    bottom: 18,
    border: `1px solid ${COLOR.line}`,
  },
  header: {
    backgroundColor: COLOR.tealDark,
    color: COLOR.white,
    paddingHorizontal: 34,
    paddingVertical: 26,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eyebrow: {
    fontSize: 9,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "#8fe3c7",
  },
  packId: {
    fontSize: 12,
    marginTop: 6,
    color: "rgba(255,255,255,0.85)",
  },
  certMeta: {
    fontSize: 9,
    marginTop: 3,
    color: "rgba(255,255,255,0.6)",
  },
  gradeLabel: {
    fontSize: 15,
    color: COLOR.white,
  },
  gradeUse: {
    fontSize: 9,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
    maxWidth: 160,
  },
  body: {
    padding: 34,
  },
  sectionTitle: {
    fontSize: 13,
    marginBottom: 12,
    color: COLOR.navy,
  },
  specGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  specItem: {
    width: "50%",
    marginBottom: 14,
  },
  specLabel: {
    fontSize: 8,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: COLOR.slate,
  },
  specValue: {
    fontSize: 12,
    marginTop: 3,
    color: COLOR.navy,
  },
  warrantyBox: {
    marginTop: 8,
    backgroundColor: COLOR.surface,
    padding: 14,
    borderRadius: 4,
  },
  warrantyTitle: {
    fontSize: 11,
    color: COLOR.navy,
  },
  warrantyBody: {
    fontSize: 9,
    color: COLOR.slate,
    marginTop: 4,
    lineHeight: 1.4,
  },
  footer: {
    position: "absolute",
    left: 34,
    right: 34,
    bottom: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTop: `1px solid ${COLOR.line}`,
    paddingTop: 12,
  },
  footerText: {
    fontSize: 7.5,
    color: COLOR.slate,
    maxWidth: 340,
    lineHeight: 1.4,
  },
  qrCaption: {
    fontSize: 7,
    color: COLOR.slate,
    marginTop: 4,
    textAlign: "center",
  },
  watermarkLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  watermarkText: {
    position: "absolute",
    fontSize: 20,
    color: COLOR.tealDark,
    opacity: 0.055,
    letterSpacing: 2,
  },
});

function GradeSealSvg({ grade, size = 60 }: { grade: Grade; size?: number }) {
  const color = GRADE_HEX[grade];
  const label = grade === "Scrap" ? "S" : grade;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={47} stroke={color} strokeWidth={2.5} fill="none" />
      <Circle cx={50} cy={50} r={40} stroke={color} strokeWidth={1} fill="none" />
      <Text
        x={50}
        y={62}
        style={{ fontSize: 40 }}
        fill={color}
        textAnchor="middle"
      >
        {label}
      </Text>
    </Svg>
  );
}

function Watermark({ packId }: { packId: string }) {
  const label = `ECO-EV VERIFIED  ·  ${packId}`;
  const rows = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 3; col++) {
      rows.push(
        <Text
          key={`${row}-${col}`}
          style={[
            styles.watermarkText,
            {
              top: row * 150 - 40,
              left: col * 260 - 90,
              transform: "rotate(-32deg)",
            },
          ]}
        >
          {label}
        </Text>
      );
    }
  }
  return <View style={styles.watermarkLayer} fixed>{rows}</View>;
}

export interface CertificatePdfData {
  packId: string;
  grade: Grade;
  chemistry: string;
  capacityKwh: number;
  originalCapacityKwh: number;
  capacityRetainedPct: number;
  recommendedUse: string;
  warrantyMonths: number;
  warrantyCycles: number;
  priceInr: number;
  originalOwnerType: string;
  hubLocation: string;
  certifiedDate: string | Date;
  verifyUrl: string;
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.specItem}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
}

async function CertificateDocument(data: CertificatePdfData) {
  const date = new Date(data.certifiedDate);
  const certifiedOn = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const qrDataUrl = await QRCode.toDataURL(data.verifyUrl, {
    margin: 0,
    width: 200,
    color: { dark: COLOR.navy, light: "#ffffff" },
  });

  return (
    <Document
      title={`Eco-EV Certificate — ${data.packId}`}
      author="Eco-EV"
      subject="Battery Health Score Certificate"
    >
      <Page size="A4" style={styles.page}>
        <Watermark packId={data.packId} />
        <View style={styles.frame} fixed />

        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Health Score Certificate</Text>
            <Text style={styles.packId}>{data.packId}</Text>
            <Text style={styles.certMeta}>
              Certified {certifiedOn} · {data.hubLocation}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <GradeSealSvg grade={data.grade} />
            <View>
              <Text style={styles.gradeLabel}>{GRADE_COPY[data.grade].label}</Text>
              <Text style={styles.gradeUse}>{data.recommendedUse}</Text>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>Specifications</Text>
          <View style={styles.specGrid}>
            <Spec label="Chemistry" value={data.chemistry} />
            <Spec label="Original owner" value={data.originalOwnerType} />
            <Spec label="Rated capacity" value={`${data.capacityKwh} kWh`} />
            <Spec label="Original capacity" value={`${data.originalCapacityKwh} kWh`} />
            <Spec label="Capacity retained" value={`${data.capacityRetainedPct}%`} />
            <Spec label="Price" value={formatInr(data.priceInr)} />
          </View>

          <View style={styles.warrantyBox}>
            <Text style={styles.warrantyTitle}>
              {data.warrantyMonths}-month / {data.warrantyCycles}-cycle warranty
            </Text>
            <Text style={styles.warrantyBody}>
              Covers capacity fade below the certified threshold and BMS faults. Excludes
              post-resale physical damage.
            </Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            This certificate is issued by Eco-EV following a six-stage grading process
            (visual/mechanical, BMS history, insulation, capacity test, impedance spectroscopy,
            thermal imaging). It certifies the condition of the battery pack identified above as
            of the certification date and does not constitute a resale warranty beyond the terms
            stated. Reproduction or alteration voids authenticity.
          </Text>
          <View>
            <Image src={qrDataUrl} style={{ width: 56, height: 56 }} />
            <Text style={styles.qrCaption}>Scan to verify</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function generateCertificatePdf(data: CertificatePdfData): Promise<Buffer> {
  const doc = await CertificateDocument(data);
  return renderToBuffer(doc);
}
