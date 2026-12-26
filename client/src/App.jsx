import { useEffect, useRef, useState } from "react";
import AdmissionForm from "./AdmissionForm.jsx";
import LoginPortal from "./LoginPortal.jsx";
import NoticePopup from "./NoticePopup.jsx";
import PortalLogin from "./PortalLogin.jsx";
import StudentDashboard from "./StudentDashboard.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import StudentPasswordChange from "./StudentPasswordChange.jsx";
import {
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  GraduationCap,
  IdCard,
  Landmark,
  LogOut,
  MapPin,
  Mail,
  Menu,
  Microscope,
  Phone,
  ShieldCheck,
  Sprout,
  Sparkles,
  Stethoscope,
  Trophy,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

const portalLoginPages = {
  "/login": {
    title: "Student Login",
    description: "Access your academic portal",
    portalName: "Student portal",
    icon: GraduationCap,
  },
  "/admin/login": {
    title: "Admin Login",
    description: "Secure access for management",
    portalName: "Administrator portal",
    icon: UserRound,
  },
  "/center/login": {
    title: "WIEP Login",
    description: "Access your branch management portal",
    portalName: "WIEP portal",
    icon: Landmark,
  },
  "/member/login": {
    title: "Member Login",
    description: "Access your member dashboard",
    portalName: "Member portal",
    icon: UsersRound,
  },
};

const programs = [
  {
    title: "School of Legal Studies",
    approval: "BCI Approved",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: Landmark,
    featured: true,
  },
  {
    title: "School of Agriculture",
    approval: "ICAR Approved",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: Sprout,
  },
  {
    title: "School of Paramedical",
    approval: "DME Approved",
    type: "Certificate | Diploma | UG | Research",
    icon: Stethoscope,
  },
  {
    title: "School of Social Science & Humanities",
    approval: "UGC Recognized",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: UsersRound,
  },
  {
    title: "School of Library Science",
    approval: "State Approved",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: BookOpen,
  },
  {
    title: "School of Computer Science & Technology",
    approval: "AICTE Approved",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: Building2,
  },
  {
    title: "School of Commerce & Management",
    approval: "UGC Approved",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: Microscope,
  },
  {
    title: "School of Vocational Studies",
    type: "Certificate | Diploma | UG, PG | Research",
    icon: Sparkles,
    featuredWide: true,
  },
];

const recognitions = [
  {
    title: "Established under Andhra Pradesh Act No. 18 of 2018",
    image: "/images/ugc-DnhIju5Y.webp",
    links: ["Andhra Pradesh Act No. 18 of 2018", "Notification on Enforcement"],
  },
  {
    title: "Under Section 2(f) of UGC Act 1956",
    image: "/images/ugc-DnhIju5Y.webp",
    links: ["Extract of UGC letter", "SAU List of Universities"],
  },
  {
    title: "Member of Association of Indian Universities (AIU)",
    image: "/images/aiu-sOQQs__b.svg",
    links: ["AIU Letter for Membership"],
  },
  {
    title: "All India Council for Technical Education (AICTE)",
    image: "/images/aicte-DVXTfoIv.webp",
    links: ["AICTE Public Notice"],
  },
  {
    title: "PCI Approved",
    image: "/images/Pharmacy_Council_of_India_Logo-yEuJ-Bz3.webp",
    links: ["PCI Approval (2025-2026)", "PCI Approval (2026-2027)"],
  },
  {
    title: "Bar Council of India Approved",
    image: "/images/bci-DtI07HqT.webp",
    links: ["BCI Approval", "BCI Approval List"],
  },
];

const whyChooseItems = [
  {
    title: "Academic Excellence",
    description: "Comprehensive programs in Management, faculty of science, and Tech, guided by experts who prioritize high standards.",
    icon: GraduationCap,
  },
  {
    title: "Industry-Oriented",
    description: "Our curriculum bridges the gap between classroom theory and real-world industrial application.",
    icon: Building2,
  },
  {
    title: "Modern Infrastructure",
    description: "State-of-the-art labs, expansive libraries, and sports complexes designed for a holistic experience.",
    icon: Landmark,
  },
  {
    title: "Research & Innovation",
    description: "Promoting discovery through dedicated research centers and collaborations with global leaders.",
    icon: Microscope,
  },
];

const academicCourses = [
  {
    title: "Bachelor of Technology",
    description: "4-year engineering program with industry focus",
    duration: "4 YEARS",
    watermark: "BAC",
  },
  {
    title: "Master of Technology",
    description: "Advanced philosophy and research",
    duration: "2 YEARS",
    watermark: "MAS",
  },
  {
    title: "Bachelor of Science",
    description: "Science-based undergraduate program",
    duration: "3 YEARS",
    watermark: "BAC",
  },
  {
    title: "Master of Business Administration",
    description: "Leadership and business management program",
    duration: "2 YEARS",
    watermark: "MAS",
  },
  {
    title: "Computer Science",
    description: "Master software development, artificial intelligence, and complex data analytics.",
    duration: "3 YEARS",
    watermark: "COM",
  },
  {
    title: "Faculty of Law",
    description: "Comprehensive legal education focusing on corporate, criminal, and international law.",
    duration: "3 YEARS",
    watermark: "FAC",
  },
];

const campusHighlights = [
  { title: "RANKED NO. 1", description: "EDUCATIONAL LEADER", icon: Trophy },
  { title: "ANTI RAGGING", description: "SECURED CAMPUS", icon: ShieldCheck },
  { title: "TIE-UP WITH", description: "RESEARCH BODIES", icon: UsersRound },
  { title: "INDUSTRY", description: "EXPOSURE", icon: Building2 },
  { title: "24X7", description: "SECURED CAMPUS", icon: Clock },
  { title: "MEDICAL", description: "FACILITIES IN CAMPUS", icon: Stethoscope },
];

const testimonials = [
  {
    quote: "The placement cell here is exceptional. I secured a package with a top MNC thanks to the rigorous mock interviews and technical workshops organized by the faculty.",
    name: "Tangi Ravikumar",
    course: "Bachelor of Science | Final Year",
    image: "/images/testimonial-tangi.png",
  },
  {
    quote: "What I love most is the balance between academics and the annual cultural fest. It feels like a second home, and the mentors are always available for guidance.",
    name: "Priya Sharma",
    course: "MBA Marketing | Batch of 2025",
    image: "/images/testimonial-priya.png",
  },
  {
    quote: "The state-of-the-art design labs and the industry exposure we get through guest lectures from experts have completely transformed my creative perspective.",
    name: "Rohan Das",
    course: "B.Des Fashion Design | 2nd Year",
    image: "/images/testimonial-rohan.png",
  },
];

const slides = [
  {
    eyebrow: "SAVEETHA AMARAVATI UNIVERSITY",
    title: "Your Future Starts Here",
    description: "Join Saveetha Amaravati University and unlock endless opportunities.",
    image: "/images/1.webp",
  },
  {
    eyebrow: "SAVEETHA AMARAVATI UNIVERSITY",
    title: "A Campus Designed for Success",
    description: "Explore a modern campus with advanced labs, digital classrooms, and student-friendly facilities.",
    image: "/images/2.webp",
  },
  {
    eyebrow: "SAVEETHA AMARAVATI UNIVERSITY",
    title: "Excellence in Education & Innovation",
    description: "Experience cutting-edge learning, research opportunities, and industry-focused curriculum.",
    image: "/images/3.webp",
  },
  {
    eyebrow: "SAVEETHA AMARAVATI UNIVERSITY",
    title: "Admissions Open 2026",
    description: "Apply now for undergraduate, postgraduate, and professional programs designed for global careers.",
    image: "/images/4.webp",
  },
];

function BrandMark() {
  return (
    <span className="brand-mark">
      <img src="/university-logo.png" alt="" />
    </span>
  );
}

function UniversitySite() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [admissionOpen, setAdmissionOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(true);
  const [universityAboutExpanded, setUniversityAboutExpanded] = useState(false);
  const [activeStudent, setActiveStudent] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function checkStudentSession() {
      try {
        const response = await fetch("/api/auth/session", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (cancelled) return;
        if (!response.ok) {
          setActiveStudent(null);
          setProfileMenuOpen(false);
          return;
        }
        const result = await response.json().catch(() => ({}));
        if (!cancelled && result.authenticated && result.student && typeof result.student === "object") {
          setActiveStudent(result.student);
        } else if (!cancelled) {
          setActiveStudent(null);
          setProfileMenuOpen(false);
        }
      } catch {
        // Keep current UI state on transient network errors.
      }
    }

    checkStudentSession();

    const handlePageShow = () => checkStudentSession();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") checkStudentSession();
    };
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;

    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") setProfileMenuOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);

  async function handleStudentLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/student/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
    } finally {
      setActiveStudent(null);
      setProfileMenuOpen(false);
      setSigningOut(false);
    }
  }

  const activeStudentName = activeStudent?.fullName?.trim() || "Student";
  const activeStudentPhoto = typeof activeStudent?.photoUrl === "string"
    ? activeStudent.photoUrl.trim()
    : "";
  const activeStudentInitials = activeStudentName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const studentNeedsPasswordReset = Boolean(activeStudent?.passwordResetRequired);
  const canViewIdCard = !studentNeedsPasswordReset && activeStudent?.documentAccess?.idCard !== false;
  const canViewAdmitCard = !studentNeedsPasswordReset && activeStudent?.documentAccess?.admitCard !== false;
  const canViewResults = !studentNeedsPasswordReset && activeStudent?.documentAccess?.results !== false;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  const slide = slides[activeSlide];
  const moveSlide = (direction) => {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  };
  const moveTestimonial = (direction) => {
    setActiveTestimonial((current) => (current + direction + testimonials.length) % testimonials.length);
  };

  return (
    <>
      <div className="utility-bar" id="page-top">
        <div className="container utility-inner">
          <div className="utility-contact">
            <a href="mailto:info@sauni.in">
              <Mail size={14} />
              info@sauni.in
            </a>
            <a href="tel:+918409280259">
              <Phone size={14} />
              +91 8409280259
            </a>
          </div>
          {activeStudent ? (
            <div className="utility-profile" ref={profileMenuRef}>
              <button
                type="button"
                className="utility-profile-trigger"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                onClick={() => setProfileMenuOpen((open) => !open)}
              >
                <span className="utility-profile-avatar">
                  {activeStudentInitials || "S"}
                  {activeStudentPhoto && !studentNeedsPasswordReset && (
                    <img
                      src={activeStudentPhoto}
                      alt=""
                      onError={(event) => event.currentTarget.remove()}
                    />
                  )}
                </span>
                <span className="utility-profile-name">{activeStudentName}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div className="utility-profile-menu" role="menu" aria-label="Student account">
                  <div className="utility-profile-menu-header">
                    <span className="utility-profile-menu-avatar">
                      {activeStudentInitials || "S"}
                      {activeStudentPhoto && !studentNeedsPasswordReset && (
                        <img
                          src={activeStudentPhoto}
                          alt=""
                          onError={(event) => event.currentTarget.remove()}
                        />
                      )}
                    </span>
                    <div>
                      <strong>{activeStudentName}</strong>
                      <span>
                        {studentNeedsPasswordReset
                          ? "Change temporary password"
                          : activeStudent.enrollmentNo || activeStudent.email}
                      </span>
                    </div>
                  </div>
                  <div className="utility-profile-menu-links">
                    <a
                      role="menuitem"
                      href={studentNeedsPasswordReset ? "/student/change-password" : "/student/dashboard"}
                    >
                      <UserRound size={15} />
                      {studentNeedsPasswordReset ? "Change Password" : "My Dashboard"}
                    </a>
                    {canViewIdCard && (
                      <a role="menuitem" href="/student/dashboard/id-card">
                        <IdCard size={15} />
                        ID Card
                      </a>
                    )}
                    {canViewAdmitCard && (
                      <a role="menuitem" href="/student/dashboard/admit-card">
                        <CreditCard size={15} />
                        Admit Card
                      </a>
                    )}
                    {canViewResults && (
                      <a role="menuitem" href="/student/dashboard/results">
                        <Award size={15} />
                        Results
                      </a>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="utility-profile-logout"
                      onClick={handleStudentLogout}
                      disabled={signingOut}
                    >
                      <LogOut size={15} />
                      {signingOut ? "Signing out..." : "Logout"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <a className="utility-login" href="/portal">
              Login
            </a>
          )}
        </div>
      </div>

      <header className="site-header">
        <div className="container masthead">
          <a className="brand" href="#home" aria-label="Saveetha Amaravati University home">
            <BrandMark />
            <span className="brand-copy">
              <strong>Saveetha Amaravati University</strong>
            </span>
          </a>

          <div className="masthead-right">
            <button
              className="button button-violet masthead-cta"
              type="button"
              onClick={() => setAdmissionOpen(true)}
            >
              ADMISSION 2026
            </button>
          </div>

          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        <nav className={`main-nav${menuOpen ? " nav-open" : ""}`} aria-label="Main navigation">
          <div className="container nav-inner">
            <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
            <a href="#academics" onClick={() => setMenuOpen(false)}>Academics</a>
            <a href="#updates" onClick={() => setMenuOpen(false)}>News</a>
            <a href="#photo-gallery-title" onClick={() => setMenuOpen(false)}>Gallery</a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>Contact us</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/download-form" target="_blank" rel="noreferrer">Download</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/wiep-Form" target="_blank" rel="noreferrer">WIEP Form</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/apply-admission" target="_blank" rel="noreferrer">
              Student Admission
            </a>
          </div>
        </nav>
      </header>

      <main>
        <section
          className={`hero hero-slide-${activeSlide}`}
          id="home"
          style={{ backgroundImage: `url("${slide.image}")` }}
          aria-label="University highlights"
        >
          <div className="hero-shade" />
          <div className="container hero-content" aria-live="polite" aria-atomic="true">
            <span className="hero-eyebrow"><span aria-hidden="true" />{slide.eyebrow}</span>
            <h1>{slide.title}</h1>
            <p>{slide.description}</p>
            <span className="hero-counter">{activeSlide + 1} / {slides.length}</span>
          </div>
          <div className="hero-controls">
            <button type="button" aria-label="Previous slide" onClick={() => moveSlide(-1)}>
              <ChevronLeft />
            </button>
            <div className="slide-dots" aria-label={`Slide ${activeSlide + 1} of ${slides.length}`}>
              {slides.map((item, index) => (
                <button
                  type="button"
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={index === activeSlide ? "true" : undefined}
                  className={index === activeSlide ? "active" : ""}
                  key={item.image}
                  onClick={() => setActiveSlide(index)}
                />
              ))}
            </div>
            <button type="button" aria-label="Next slide" onClick={() => moveSlide(1)}>
              <ChevronRight />
            </button>
          </div>
        </section>

        <section
          className="academic-banner"
          aria-labelledby="academic-banner-title"
          style={{ backgroundImage: 'url("/images/5.jpg")' }}
        >
          <div className="academic-banner-shade" />
          <div className="academic-banner-content">
            <span className="academic-banner-eyebrow">EXCELLENCE IN ACADEMICS</span>
            <h2 id="academic-banner-title">Shaping Futures Through Quality Education</h2>
            <p>
              Industry-oriented programs, experienced faculty, and a modern campus
              designed for tomorrow&apos;s leaders.
            </p>
            <div className="academic-banner-actions">
              <button
                className="academic-banner-apply"
                type="button"
                onClick={() => setAdmissionOpen(true)}
              >
                APPLY NOW
              </button>
              <a className="academic-banner-explore" href="#academics">
                EXPLORE PROGRAMS
              </a>
            </div>
          </div>
        </section>

        <section className="university-about" id="about" aria-labelledby="university-about-title">
          <div className="university-about-content">
            <h2 id="university-about-title">
              Saveetha Amaravati University –<br />
              Leading Higher Education &amp;<br />
              Innovation Hub
            </h2>
            <span className="university-about-divider" />
            <p
              className={`university-about-copy${universityAboutExpanded ? " expanded" : ""}`}
              id="university-about-copy"
            >
              Saveetha Amaravati University is a modern institution dedicated to providing
              high-quality higher education, research opportunities, and industry-focused
              learning. The university is committed to developing future leaders, innovators,
              and professionals through a strong combination of academic excellence, practical
              exposure, and value-based education. Established with the vision of transforming
              education into a powerful tool for personal growth, professional success, and
              national development, Saveetha Amaravati University focuses on nurturing talent
              and preparing students for the challenges of the global workforce. With a
              progressive academic approach and a commitment to innovation, the university aims
              to build a Centre of Excellence in education, research, technology, management,
              and applied sciences. Students benefit from an environment that combines modern
              teaching methods, advanced technology, and holistic development.
            </p>
            <button
              className="university-about-toggle"
              type="button"
              aria-expanded={universityAboutExpanded}
              aria-controls="university-about-copy"
              onClick={() => setUniversityAboutExpanded((expanded) => !expanded)}
            >
              {universityAboutExpanded ? "READ LESS" : "READ MORE"}
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        <section className="updates-section" id="updates" aria-labelledby="updates-title">
          <div className="container updates-container">
            <div className="news-heading">
              <h2 id="updates-title">News &amp; Updates</h2>
              <span aria-hidden="true" />
            </div>
            <div className="updates-grid">
              <article className="news-card">
                <h3 className="news-card-title campus-news-title">Campus News</h3>
                <a className="news-item" href="#admissions">
                  <span className="news-initial" aria-hidden="true">N</span>
                  <span className="news-copy">
                    <strong>Admissions open for 2026 session</strong>
                    <time dateTime="2026-03-12">Date: 2026-03-12</time>
                  </span>
                </a>
                <a className="news-view-all" href="#admissions">VIEW ALL</a>
              </article>
              <article className="news-card">
                <h3 className="news-card-title announcements-title">Announcements</h3>
                <a className="news-item" href="#admissions">
                  <span className="news-initial" aria-hidden="true">N</span>
                  <span className="news-copy">
                    <strong>PhD Entrance Test registration started</strong>
                    <time dateTime="2026-03-11">Date: 2026-03-11</time>
                  </span>
                </a>
                <a className="news-view-all" href="#admissions">VIEW ALL</a>
              </article>
              <article className="news-card">
                <h3 className="news-card-title university-news-title">University News</h3>
                <a className="news-item" href="#academics">
                  <span className="news-initial" aria-hidden="true">N</span>
                  <span className="news-copy">
                    <strong>New academic programs announced</strong>
                    <time dateTime="2026-03-10">Date: 2026-03-10</time>
                  </span>
                </a>
                <a className="news-view-all" href="#academics">VIEW ALL</a>
              </article>
            </div>
          </div>
        </section>

        <section className="university-video-section" aria-label="University 3D Model">
          <iframe
            className="university-video"
            src="https://www.youtube.com/embed/JiIv689sp7s?si=raiEYKw2ym2HEo4f"
            title="University 3D Model - Saveetha Amaravati University"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            loading="lazy"
          />
        </section>

        <section className="futuristic-courses" id="academics" aria-labelledby="courses-title">
          <div className="courses-container">
            <header className="courses-heading">
              <span className="courses-eyebrow"><span aria-hidden="true" /> EXPLORE</span>
              <h2 id="courses-title">Futuristic Courses</h2>
              <p>at Saveetha Amaravati</p>
            </header>
            <div className="courses-grid">
              {programs.map(({ title, type, approval, icon: Icon, featured, featuredWide }) => (
                <article
                  className={`course-card${featured ? " course-card-featured" : ""}${featuredWide ? " course-card-wide" : ""}`}
                  key={title}
                >
                  <a className="course-card-link" href="#admissions" aria-label={`Explore ${title}`}>
                    <span className="course-icon"><Icon size={15} strokeWidth={2.2} /></span>
                    {approval && <span className="course-approval">{approval}</span>}
                    <span className="course-copy">
                      <strong>{title}</strong>
                      <small>{type}</small>
                    </span>
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="journey-banner" aria-label="Your journey to excellence starts here">
          <img
            src="/images/bottomBanner-D7ZwPypg.webp"
            alt="Saveetha Amaravati University. Dream Big. Achieve Bigger. Your journey to excellence starts here."
            loading="lazy"
            decoding="async"
          />
        </section>

        <section className="recognitions-section" aria-labelledby="recognitions-title">
          <div className="recognitions-container">
            <header className="recognitions-heading">
              <span className="recognitions-eyebrow"><span aria-hidden="true" /> RECOGNITIONS</span>
              <h2 id="recognitions-title">Approvals &amp; Accreditation</h2>
              <p>
                Saveetha Amaravati University operates in accordance with the norms of the
                University Grants Commission (UGC) and adheres to the provisions of the UGC
                Act, 1956. The institution is dedicated to upholding high academic standards
                and obtaining necessary recognitions to support quality education.
              </p>
            </header>
            <div className="recognitions-grid">
              {recognitions.map(({ title, image, links }) => (
                <article className="recognition-card" key={title}>
                  <img className="recognition-watermark" src={image} alt="" aria-hidden="true" />
                  <span className="recognition-emblem" aria-hidden="true">
                    <img src={image} alt="" />
                  </span>
                  <h3>{title}</h3>
                  <div className="recognition-links">
                    {links.map((label) => (
                      <a href="#admissions" key={label} title={`Request ${label}`}>
                        {label}
                        <ArrowRight size={11} />
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="why-choose-section" aria-labelledby="why-choose-title">
          <div className="why-choose-container">
            <header className="why-choose-heading">
              <span className="why-choose-rule" />
              <h2 id="why-choose-title">
                <span>WHY CHOOSE</span>
                <em>SAVEETHA AMARAVATI?</em>
              </h2>
              <p>Discover what sets our university apart in delivering world-class education</p>
            </header>
            <div className="why-choose-grid">
              {whyChooseItems.map(({ title, description, icon: Icon }) => (
                <article className="why-choice-card" key={title}>
                  <span className="why-choice-icon"><Icon size={20} strokeWidth={2} /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
            <div className="achievement-panel">
              <h3>Our <span>Achievement</span></h3>
              <p>Trusted by thousands of students worldwide</p>
              <div className="achievement-stats">
                <div><strong>100+</strong><span>PROGRAMS</span></div>
                <div><strong>200+</strong><span>EXPERT FACULTY</span></div>
                <div><strong>5,000+</strong><span>GLOBAL STUDENTS</span></div>
                <div><strong>50+</strong><span>RESEARCH CENTERS</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="our-programs-section" aria-labelledby="our-programs-title">
          <div className="our-programs-container">
            <header className="our-programs-heading">
              <span className="our-programs-eyebrow"><span aria-hidden="true" /> ACADEMICS</span>
              <h2 id="our-programs-title">Our Programs</h2>
              <p>
                Explore industry-relevant courses designed to foster innovation, critical
                thinking, and real-world success.
              </p>
            </header>
            <div className="academic-courses-grid">
              {academicCourses.map(({ title, description, duration, watermark }) => (
                <article className="academic-course-card" key={title}>
                  <span className="academic-course-watermark" aria-hidden="true">{watermark}</span>
                  <span className="academic-course-rule" />
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <div className="academic-course-footer">
                    <span><Clock size={11} /> {duration}</span>
                    <a href="#admissions" aria-label={`Details about ${title}`}>
                      Details <ArrowRight size={12} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="academic-journey-cta" id="admissions" aria-labelledby="academic-journey-title">
          <div>
            <h2 id="academic-journey-title">Start Your Academic Journey Today</h2>
            <p>Admissions are open for the upcoming session. Apply now and secure your future.</p>
            <button type="button" onClick={() => setAdmissionOpen(true)}>Apply Now</button>
          </div>
        </section>

        <section className="photo-gallery-section" aria-labelledby="photo-gallery-title">
          <div className="photo-gallery-container">
            <header className="photo-gallery-heading">
              <h2 id="photo-gallery-title"><span>Photo</span> <em>Gallery</em></h2>
              <span className="photo-gallery-rule" />
              <p>
                A visual journey through the vibrant student life, prestigious ceremonies,
                and innovative learning at our university.
              </p>
            </header>
            <div className="photo-gallery-grid">
              {[1, 2, 3].map((photo) => (
                <figure className="photo-gallery-card" key={photo}>
                  <img
                    src="/images/3.webp"
                    alt="Graduate celebrating an academic achievement"
                    loading="lazy"
                  />
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="campus-highlights-section" id="campus" aria-labelledby="campus-highlights-title">
          <div className="campus-highlights-heading">
            <h2 id="campus-highlights-title">
              <span>LEADING THE WAY IN</span>
              <em>EDUCATION</em>
            </h2>
            <span className="campus-highlights-rule" />
          </div>
          <div className="campus-highlights-panel">
            <div className="campus-highlights-grid">
              {campusHighlights.map(({ title, description, icon: Icon }) => (
                <article className="campus-highlight-item" key={title}>
                  <span><Icon size={16} strokeWidth={2.4} /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="testimonials-section" aria-labelledby="testimonials-title">
          <div className="testimonials-container">
            <header className="testimonials-heading">
              <span>TESTIMONIALS</span>
              <h2 id="testimonials-title">What Our <em>Students Say</em></h2>
              <span className="testimonials-rule" aria-hidden="true" />
            </header>

            <div className="testimonial-carousel">
              <button
                className="testimonial-arrow"
                type="button"
                aria-label="Previous testimonial"
                onClick={() => moveTestimonial(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <article className="testimonial-card" aria-live="polite">
                <img
                  className="testimonial-avatar"
                  src={testimonials[activeTestimonial].image}
                  alt=""
                />
                <div className="testimonial-copy">
                  <blockquote>{testimonials[activeTestimonial].quote}</blockquote>
                  <strong>{testimonials[activeTestimonial].name}</strong>
                  <span>{testimonials[activeTestimonial].course}</span>
                </div>
              </article>
              <button
                className="testimonial-arrow"
                type="button"
                aria-label="Next testimonial"
                onClick={() => moveTestimonial(1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="testimonial-dots" aria-label="Choose a testimonial">
              {testimonials.map((testimonial, index) => (
                <button
                  type="button"
                  key={testimonial.name}
                  aria-label={`Show testimonial ${index + 1}`}
                  aria-current={index === activeTestimonial ? "true" : undefined}
                  className={index === activeTestimonial ? "active" : ""}
                  onClick={() => setActiveTestimonial(index)}
                />
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="site-footer" id="contact">
        <div className="container footer-main">
          <div className="footer-column">
            <h3>Academics &amp; Admissions</h3>
            <a href="#academics">Programs offered</a>
            <button type="button" onClick={() => setAdmissionOpen(true)}>Apply for 2026</button>
            <a href="#admissions">Fee structure</a>
            <a href="#updates">Academic calendar</a>
            <a href="/portal">E-learning portal</a>
          </div>
          <div className="footer-column">
            <h3>Campus Life</h3>
            <a href="#campus">Hostel &amp; dining</a>
            <a href="#campus">Student clubs</a>
            <a href="#academics">Library resources</a>
            <a href="#about">Innovation cell</a>
            <a href="#admissions">Career opportunities</a>
          </div>
          <div className="footer-column">
            <h3>Statutory Compliances</h3>
            <a href="https://saveethaamaravatiuniversity.ac.in/" target="_blank" rel="noreferrer">Mandatory disclosures</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/" target="_blank" rel="noreferrer">Equal opportunity cell</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/" target="_blank" rel="noreferrer">Anti-ragging committee</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/" target="_blank" rel="noreferrer">Privacy policy</a>
            <a href="https://saveethaamaravatiuniversity.ac.in/" target="_blank" rel="noreferrer">Terms of use</a>
          </div>
          <div className="footer-column footer-contact">
            <h3>Contact Us</h3>
            <a href="tel:+918409280259"><Phone size={14} />+91-8409280259</a>
            <a href="mailto:info@sauni.in"><Mail size={14} />info@sauni.in</a>
            <a href="mailto:vc@sauni.in"><Mail size={14} />vc@sauni.in</a>
            <div className="footer-address"><MapPin size={14} /><span>Vaishnavi Complex, Vijayawada, Andhra Pradesh, 520008</span></div>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} SAVEETHA AMARAVATI UNIVERSITY. ALL RIGHTS RESERVED.
        </div>
      </footer>
      <a className="back-to-top" href="#page-top" aria-label="Back to top"><ArrowUp size={19} /></a>
      {noticeOpen && !admissionOpen && <NoticePopup onClose={() => setNoticeOpen(false)} />}
      {admissionOpen && <AdmissionForm onClose={() => setAdmissionOpen(false)} />}
    </>
  );
}

function App() {
  const { pathname } = window.location;
  if (pathname === "/portal") return <LoginPortal />;
  if (pathname === "/admin/dashboard") return <AdminDashboard />;
  if (pathname === "/student/change-password") return <StudentPasswordChange />;
  if (pathname === "/student-dashboard/id-card" || pathname === "/student/dashboard/id-card") {
    return <StudentDashboard showIdCardOnLoad />;
  }
  if (pathname === "/student-dashboard/admit-card" || pathname === "/student/dashboard/admit-card") {
    return <StudentDashboard showAdmitCardOnLoad />;
  }
  if (pathname === "/student-dashboard/results" || pathname === "/student/dashboard/results") {
    return <StudentDashboard showResultsOnLoad />;
  }
  if (pathname === "/student/dashboard" || pathname === "/student-dashboard") {
    return <StudentDashboard />;
  }
  const portalLoginPage = portalLoginPages[pathname];
  if (portalLoginPage) return <PortalLogin {...portalLoginPage} />;
  return <UniversitySite />;
}

export default App;
