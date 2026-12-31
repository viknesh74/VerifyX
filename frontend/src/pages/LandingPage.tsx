import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck,
  FileText,
  Film,
  Fingerprint,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  Radio,
  Scale,
  Scan,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

const SAMPLE_MODES = [
  {
    key: 'image',
    label: 'Image Scan',
    file: 'press_brief_frame_04.png',
    model: 'CommunityForensics-ViT + EfficientNet-B4 CNN',
    status: 'SUSPICIOUS',
    statusColor: '#FF4D67',
    score: '91.4% Synthetic Signal',
    hash: '8f9e2a41c0b3...77d4',
    indicators: [
      'ViT generator artifact probability: 91.4%',
      'High-frequency FFT residual anomaly detected',
      'No C2PA cryptographic provenance manifest',
    ],
  },
  {
    key: 'video',
    label: 'Video Timeline',
    file: 'cctv_statement_clip.mp4',
    model: 'OpenCV ResNet-10 Face + EfficientNet-B4',
    status: 'SUSPICIOUS',
    statusColor: '#FF4D67',
    score: '4 / 12 Sampled Frames Flagged',
    hash: '3c17a90b55e1...19f2',
    indicators: [
      'Facial swap artifacts spiked at t=3.2s – t=5.8s',
      'Inter-frame sampling disclosure applied',
      'Original EXIF camera chain stripped',
    ],
  },
  {
    key: 'audio',
    label: 'Audio Voice',
    file: 'urgent_voice_dispatch.wav',
    model: 'Wav2Vec2-Deepfake-V2 + Librosa Spectral',
    status: 'UNABLE TO VERIFY',
    statusColor: '#FFB547',
    score: '14.2% Synthetic Signal (Clean)',
    hash: 'a901e742d418...8e0c',
    indicators: [
      'No synthetic vocoder signature flagged',
      'Natural pitch variance & spectral rolloff',
      'No cryptographic origin hash supplied',
    ],
  },
  {
    key: 'document',
    label: 'Document',
    file: 'signed_clearance_notice.pdf',
    model: 'PyMuPDF + Tesseract OCR + PyHanko PKCS#7',
    status: 'VERIFIED',
    statusColor: '#23D5A0',
    score: 'PKCS#7 Signature + SHA-256 Intact',
    hash: 'e712f483aa90...52b1',
    indicators: [
      'Full ByteRange PKCS#7 signature validated',
      'Native PDF text matches Tesseract OCR (98.4%)',
      'Zero incremental post-sign %%EOF edits',
    ],
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [activeSample, setActiveSample] = useState(0);
  const [modalTopic, setModalTopic] = useState<'privacy' | 'terms' | 'contact' | null>(null);

  const sample = SAMPLE_MODES[activeSample];

  return (
    <div className="min-h-screen bg-[#080D19] text-[#F5F7FF] selection:bg-[#00E5FF]/25">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#1A2742]/90 bg-[#080D19]/85 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <Logo to="/" />
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#8994A8]">
            <a href="#home" className="hover:text-[#00E5FF] transition">Home</a>
            <a href="#technology" className="hover:text-[#00E5FF] transition">Technology</a>
            <a href="#how-it-works" className="hover:text-[#00E5FF] transition">How It Works</a>
            <a href="#about" className="hover:text-[#00E5FF] transition">About</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080D19] shadow-glow-sm hover:brightness-110 transition"
              >
                <span>Open Console</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-[#243452] bg-[#101827] px-4 py-2 text-xs sm:text-sm font-medium text-[#F5F7FF] hover:border-[#00E5FF]/50 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080D19] shadow-glow-sm hover:brightness-110 transition"
                >
                  Start Verification
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden forensic-grid pt-14 pb-20 lg:pt-20 lg:pb-28 border-b border-[#17233B]">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#00E5FF]/10 blur-[130px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/5 h-96 w-96 rounded-full bg-[#3867FF]/12 blur-[140px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/30 bg-[#101827]/90 px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#00E5FF]">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              Dubai Police DeepfakeX Challenge // Digital Forensics
            </div>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-[56px] font-bold leading-[1.06] tracking-tight text-[#F5F7FF]">
              TRUST WHAT YOU SEE.{' '}
              <span className="bg-gradient-to-r from-[#00E5FF] to-[#3867FF] bg-clip-text text-transparent">
                VERIFY WHAT YOU SHARE.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#8994A8] leading-relaxed max-w-xl">
              An intelligent digital forensics platform that analyses digital media, identifies manipulation indicators, and verifies content authenticity.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? '/dashboard/analyze' : '/login'}
                className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-6 py-3.5 text-sm font-bold text-[#080D19] shadow-glow hover:brightness-110 transition"
              >
                <Scan className="h-4 w-4" />
                START VERIFICATION
              </Link>
              <a
                href="#technology"
                className="inline-flex items-center gap-2 rounded-xl border border-[#243452] bg-[#101827]/90 px-6 py-3.5 text-sm font-semibold text-[#F5F7FF] hover:border-[#00E5FF]/45 transition"
              >
                EXPLORE TECHNOLOGY
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#1A2742]">
              <div>
                <p className="font-display text-xl font-bold text-[#F5F7FF]">4 Modalities</p>
                <p className="text-xs text-[#8994A8] mt-0.5">Image, Video, Audio, PDF</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#00E5FF]">ViT + CNN</p>
                <p className="text-xs text-[#8994A8] mt-0.5">Pretrained AI Forensics</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#23D5A0]">C2PA + SHA</p>
                <p className="text-xs text-[#8994A8] mt-0.5">Cryptographic Integrity</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Digital Forensic Visualization */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="forensic-panel relative rounded-2xl p-5 sm:p-6 overflow-hidden">
              {/* Top Diagnostic Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E2E4A]">
                <div className="flex items-center gap-2">
                  <Fingerprint className="h-4 w-4 text-[#00E5FF]" />
                  <span className="font-mono text-xs font-semibold text-[#F5F7FF]">
                    SAMPLE ANALYSIS PREVIEW
                  </span>
                </div>
                <span className="rounded border border-[#FFB547]/40 bg-[#FFB547]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FFB547]">
                  DEMONSTRATION DATA
                </span>
              </div>

              {/* Modality Switcher */}
              <div className="grid grid-cols-4 gap-2 my-4">
                {SAMPLE_MODES.map((m, idx) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setActiveSample(idx)}
                    className={`rounded-lg px-2.5 py-2 text-xs font-medium transition border ${
                      activeSample === idx
                        ? 'border-[#00E5FF]/60 bg-[#00E5FF]/12 text-[#00E5FF]'
                        : 'border-[#202F4C] bg-[#080D19]/80 text-[#8994A8] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Animated Forensic Viewport */}
              <div className="relative rounded-xl border border-[#223354] bg-[#060A14] p-4 overflow-hidden">
                {/* Sweeping Scan Line */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent shadow-[0_0_15px_#00E5FF] animate-scan-beam" />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-[#00E5FF]/35 bg-[#101827]">
                      {sample.key === 'image' && <ImageIcon className="h-6 w-6 text-[#00E5FF]" />}
                      {sample.key === 'video' && <Film className="h-6 w-6 text-[#00E5FF]" />}
                      {sample.key === 'audio' && <Mic className="h-6 w-6 text-[#00E5FF]" />}
                      {sample.key === 'document' && <FileText className="h-6 w-6 text-[#00E5FF]" />}
                    </div>
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#F5F7FF]">{sample.file}</p>
                      <p className="font-mono text-[11px] text-[#8994A8] mt-0.5">{sample.model}</p>
                    </div>
                  </div>
                  <span
                    className="rounded-full px-3 py-1 font-mono text-[11px] font-bold border"
                    style={{
                      color: sample.statusColor,
                      borderColor: `${sample.statusColor}66`,
                      backgroundColor: `${sample.statusColor}18`,
                    }}
                  >
                    {sample.status}
                  </span>
                </div>

                {/* Telemetry Matrix & Fingerprint Graphic */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-4 flex flex-col items-center justify-center rounded-lg border border-[#1B2944] bg-[#0B1222] p-3">
                    <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden="true">
                      <circle cx="50" cy="50" r="42" stroke="#1E3052" strokeWidth="1.5" fill="none" strokeDasharray="4 3" />
                      <circle cx="50" cy="50" r="32" stroke="#00E5FF" strokeOpacity="0.45" strokeWidth="1.5" fill="none" />
                      <circle cx="50" cy="50" r="22" stroke="#3867FF" strokeOpacity="0.7" strokeWidth="1.5" fill="none" />
                      <path d="M36 50C36 42 42 36 50 36C58 36 64 42 64 50C64 56 60 62 54 64" stroke="#00E5FF" strokeWidth="2" fill="none" strokeLinecap="round" />
                      <path d="M43 51C43 46 46 43 50 43C54 43 57 46 57 51C57 58 51 66 47 68" stroke="#23D5A0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                    </svg>
                    <span className="font-mono text-[10px] text-[#8994A8] mt-1">
                      SHA256: {sample.hash}
                    </span>
                  </div>

                  <div className="sm:col-span-8 space-y-2">
                    <div className="rounded-lg border border-[#1B2944] bg-[#0B1222] px-3 py-2 flex items-center justify-between">
                      <span className="text-[11px] text-[#8994A8]">Primary Forensic Finding</span>
                      <span className="font-mono text-xs font-semibold text-[#00E5FF]">{sample.score}</span>
                    </div>
                    <div className="rounded-lg border border-[#1B2944] bg-[#0B1222] p-3 space-y-1.5">
                      {sample.indicators.map((ind, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-[#C7D2E5]">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#00E5FF] shrink-0" />
                          <span>{ind}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 1: The Problem */}
      <section className="py-20 bg-[#0A101E] border-b border-[#17233B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF4D67]">01 // The Problem</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF]">
              Synthetic Media Threatens Evidence Integrity
            </h2>
            <p className="text-[#8994A8]">
              Modern generative models produce photorealistic images, convincing face-swapped videos, cloned voice dispatches, and forged documents at scale.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldAlert,
                title: 'AI Deepfakes & Face Swaps',
                desc: 'Manipulated video statements and synthetic imagery undermine public trust, mislead newsrooms, and complicate cybercrime triage.',
                accent: '#FF4D67',
              },
              {
                icon: Mic,
                title: 'Voice Cloning & Impersonation',
                desc: 'Neural text-to-speech and voice conversion enable social engineering fraud, spoofed emergency calls, and executive impersonation.',
                accent: '#FFB547',
              },
              {
                icon: FileText,
                title: 'Tampered Documents & Metadata Loss',
                desc: 'Altered PDFs, hidden overlaid text layers, stripped EXIF chains, and broken signatures obscure the chain of digital custody.',
                accent: '#00E5FF',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="forensic-panel forensic-panel-hover rounded-2xl p-6 space-y-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl border"
                    style={{ borderColor: `${item.accent}44`, backgroundColor: `${item.accent}12`, color: item.accent }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F5F7FF]">{item.title}</h3>
                  <p className="text-sm text-[#8994A8] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Our Solution (4 Verification Modules) */}
      <section className="py-20 bg-[#080D19] border-b border-[#17233B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">02 // Our Solution</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF]">
              Four Specialized Forensic Verification Modules
            </h2>
            <p className="text-[#8994A8]">
              VerifyX routes every evidence upload through modality-specific deep learning detectors, structural analyzers, and cryptographic provenance verification.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: ImageIcon,
                title: 'Image Forensics',
                detail: 'Vision Transformer AI-image detection, EfficientNet-B4 face deepfake CNN, OpenCV face ROI extraction, Error Level Analysis (ELA), and EXIF/XMP inspection.',
              },
              {
                icon: Film,
                title: 'Video Frame Analysis',
                detail: 'Timeline frame sampling via OpenCV, ResNet-10 SSD face detection, per-frame deepfake scoring, interactive timestamp timeline, and explicit sampling caveats.',
              },
              {
                icon: Mic,
                title: 'Synthetic Speech Detection',
                detail: 'Wav2Vec2 sequence classification across sliding audio windows combined with Librosa spectral centroid, flatness, ZCR, and waveform telemetry.',
              },
              {
                icon: FileCheck,
                title: 'Document Authenticity',
                detail: 'PyMuPDF structural inspection, Tesseract OCR text comparison, PKCS#7 PDF digital signature validation, C2PA verification, and SHA-256 reference matching.',
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <div key={mod.title} className="forensic-panel forensic-panel-hover rounded-2xl p-6 space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F5F7FF]">{mod.title}</h3>
                  <p className="text-sm text-[#8994A8] leading-relaxed">{mod.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: How It Works */}
      <section id="how-it-works" className="py-20 bg-[#0A101E] border-b border-[#17233B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#3867FF]">03 // How It Works</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF]">
              Upload → Analyse → Verify → Report
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Upload & Validate',
                desc: 'Files undergo extension checks, magic-byte MIME verification, size limits, and isolated UUID storage with immediate SHA-256 hashing.',
              },
              {
                step: '02',
                title: 'AI & Signal Analysis',
                desc: 'Central engine routes evidence to ViT, EfficientNet-B4 CNN, Wav2Vec2, OpenCV, Librosa, and Tesseract OCR pipelines.',
              },
              {
                step: '03',
                title: 'Verify Provenance',
                desc: 'Cryptographic integrity (reference SHA-256, C2PA Content Credentials, PDF PKCS#7 signatures) is assessed separately from AI indicators.',
              },
              {
                step: '04',
                title: 'Explainable Report',
                desc: 'Generates VERIFIED, SUSPICIOUS, or UNABLE TO VERIFY verdicts with transparent rationale, model limitations, and exportable PDF dossiers.',
              },
            ].map((s) => (
              <div key={s.step} className="forensic-panel rounded-2xl p-6 relative">
                <span className="font-mono text-3xl font-bold text-[#00E5FF]/25">{s.step}</span>
                <h3 className="font-display text-lg font-semibold text-[#F5F7FF] mt-3">{s.title}</h3>
                <p className="text-sm text-[#8994A8] mt-2 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Technology Behind VerifyX */}
      <section id="technology" className="py-20 bg-[#080D19] border-b border-[#17233B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">04 // Technology Stack</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF]">
              Transparent AI Models & Forensic Libraries
            </h2>
            <p className="text-[#8994A8]">
              VerifyX integrates audited open-source pretrained models and standard cryptographic tools—never black-box claims or fabricated scores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                tag: 'Vision Transformer + Swin',
                name: 'CommunityForensics-ViT + SMOGY-Swin',
                desc: 'Validated AI-image ensemble combining CVPR 2025 CommunityForensics ViT-Small and SMOGY Swin with aspect-preserving tiling and inconclusive ambiguity checks.',
              },
              {
                tag: 'CNN + Face ROI',
                name: 'EfficientNet-B4 + OpenCV ResNet-10 SSD',
                desc: 'Detects face regions in images and video frames before scoring face swaps and GAN portraits.',
              },
              {
                tag: 'Synthetic Speech',
                name: 'Wav2Vec2-Deepfake-V2 + Librosa',
                desc: 'Windowed Wav2Vec2 audio classification paired with spectral centroid, flatness, and waveform telemetry.',
              },
              {
                tag: 'Document & OCR',
                name: 'PyMuPDF + Tesseract OCR',
                desc: 'Audits PDF metadata, revision %%EOF count, active JavaScript, and cross-checks native text vs OCR.',
              },
              {
                tag: 'Cryptographic Integrity',
                name: 'SHA-256 + PyHanko PKCS#7',
                desc: 'Computes deterministic file digests, matches trusted hashes, and validates embedded PDF signature ByteRanges.',
              },
              {
                tag: 'Content Provenance',
                name: 'C2PA Content Credentials SDK',
                desc: 'Inspects C2PA JUMBF cryptographic manifests where present to verify capture or creation lineage.',
              },
            ].map((tech) => (
              <div key={tech.name} className="forensic-panel rounded-2xl p-6 space-y-2.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#00E5FF]">
                  <Cpu className="h-3.5 w-3.5" />
                  {tech.tag}
                </span>
                <h3 className="font-display text-base font-bold text-[#F5F7FF]">{tech.name}</h3>
                <p className="text-sm text-[#8994A8] leading-relaxed">{tech.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Supported Content */}
      <section className="py-20 bg-[#0A101E] border-b border-[#17233B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-10">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#23D5A0]">05 // Supported Content</span>
            <h2 className="font-display text-3xl font-bold text-[#F5F7FF]">Evidence Format Matrix</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { type: 'Images', formats: 'JPG • JPEG • PNG • WEBP', note: 'ViT, Face CNN, ELA, FFT, EXIF, C2PA, SHA-256' },
              { type: 'Videos', formats: 'MP4 • MOV • AVI', note: 'OpenCV frame sampling, face timeline, container metadata' },
              { type: 'Audio', formats: 'WAV • MP3', note: 'Wav2Vec2 speech detection, waveform & spectral acoustics' },
              { type: 'Documents', formats: 'PDF • JPG • PNG', note: 'PyMuPDF audit, Tesseract OCR, PKCS#7 signature & C2PA' },
            ].map((c) => (
              <div key={c.type} className="forensic-panel rounded-2xl p-5 space-y-2">
                <h3 className="font-display text-lg font-bold text-[#F5F7FF]">{c.type}</h3>
                <p className="font-mono text-xs font-semibold text-[#00E5FF]">{c.formats}</p>
                <p className="text-xs text-[#8994A8] leading-relaxed">{c.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Why VerifyX */}
      <section id="about" className="py-20 bg-[#080D19] border-b border-[#17233B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">06 // Why VerifyX</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF]">
              Scientifically Grounded Multi-Layered Verification
            </h2>
            <p className="text-[#8994A8] leading-relaxed">
              Designed for police cybercrime units, forensic examiners, and investigative journalists, VerifyX refuses to conflate probabilistic AI detection with cryptographic proof.
            </p>
            <ul className="space-y-3 pt-2">
              {[
                'AI detection and cryptographic integrity are evaluated independently.',
                'Missing metadata or signatures result in UNABLE TO VERIFY—never false accusations.',
                'Every report explicitly documents model scope, frame sampling limits, and legal disclaimers.',
                'Strict upload isolation, magic-byte validation, and zero public file exposure.',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-sm text-[#C7D2E5]">
                  <CheckCircle2 className="h-4 w-4 text-[#23D5A0] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 forensic-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <Layers className="h-6 w-6 text-[#00E5FF]" />
              <h3 className="font-display text-xl font-bold text-[#F5F7FF]">Three-State Verdict Architecture</h3>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-[#23D5A0]/35 bg-[#23D5A0]/8 p-3.5">
                <p className="font-mono text-xs font-bold text-[#23D5A0]">VERIFIED</p>
                <p className="text-xs text-[#C7D2E5] mt-1">Supported by trusted SHA-256 reference match, valid C2PA credentials, or intact PDF signature with no tampering indicators.</p>
              </div>
              <div className="rounded-xl border border-[#FF4D67]/35 bg-[#FF4D67]/8 p-3.5">
                <p className="font-mono text-xs font-bold text-[#FF4D67]">SUSPICIOUS</p>
                <p className="text-xs text-[#C7D2E5] mt-1">Triggered by credible AI deepfake detections, metadata generator markers, hash mismatch, or broken signature coverage.</p>
              </div>
              <div className="rounded-xl border border-[#FFB547]/35 bg-[#FFB547]/8 p-3.5">
                <p className="font-mono text-xs font-bold text-[#FFB547]">UNABLE TO VERIFY</p>
                <p className="text-xs text-[#C7D2E5] mt-1">Insufficient provenance evidence to establish origin even when automated AI detectors flag no synthetic artifacts.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Footer */}
      <footer className="bg-[#060A14] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <Logo to="/" />
            <p className="text-xs text-[#8994A8]">
              VerifyX Digital Forensics Intelligence • Prepared for Dubai Police DeepfakeX Challenge
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#8994A8]">
            <a href="#about" className="hover:text-[#00E5FF] transition">About</a>
            <a href="#technology" className="hover:text-[#00E5FF] transition">Technology</a>
            <button type="button" onClick={() => setModalTopic('contact')} className="hover:text-[#00E5FF] transition">Contact</button>
            <button type="button" onClick={() => setModalTopic('privacy')} className="hover:text-[#00E5FF] transition">Privacy</button>
            <button type="button" onClick={() => setModalTopic('terms')} className="hover:text-[#00E5FF] transition">Terms</button>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {modalTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="forensic-panel max-w-lg w-full rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F5F7FF] capitalize flex items-center gap-2">
                {modalTopic === 'privacy' && <Lock className="h-4 w-4 text-[#00E5FF]" />}
                {modalTopic === 'terms' && <Scale className="h-4 w-4 text-[#00E5FF]" />}
                {modalTopic === 'contact' && <Shield className="h-4 w-4 text-[#00E5FF]" />}
                VerifyX {modalTopic}
              </h3>
              <button
                type="button"
                onClick={() => setModalTopic(null)}
                className="text-[#8994A8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {modalTopic === 'privacy' && (
              <p className="text-sm text-[#8994A8] leading-relaxed">
                Uploaded media files are stored strictly inside user-scoped isolated directories and never exposed over public static routes. Analysis records and PDF dossiers are accessible only to the authenticated submitting account and can be permanently deleted at any time.
              </p>
            )}
            {modalTopic === 'terms' && (
              <p className="text-sm text-[#8994A8] leading-relaxed">
                VerifyX automated AI predictions, visual residuals, acoustic metrics, and metadata checks provide supporting forensic indicators only. They must not be treated as sole or definitive legal proof without corroborating chain-of-custody verification.
              </p>
            )}
            {modalTopic === 'contact' && (
              <p className="text-sm text-[#8994A8] leading-relaxed">
                VerifyX Digital Forensics Platform — Dubai Police DeepfakeX Challenge Edition. For technical demonstrations or forensic integration inquiries, contact the VerifyX Engineering Team via your challenge portal coordinator.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
