import { useEffect } from "react";
import { ArrowRight, GraduationCap, Landmark, UserRound, UsersRound } from "lucide-react";
import "./LoginPortal.css";

const portals = [
  {
    name: "Administrator",
    description: "University Management",
    className: "administrator",
    icon: UserRound,
    href: "/admin/login",
  },
  {
    name: "WIEP Portal",
    description: "Branch Management",
    className: "wiep",
    icon: Landmark,
    href: "/center/login",
  },
  {
    name: "Student Portal",
    description: "Exam, Admit Cards & Results",
    className: "student",
    icon: GraduationCap,
    href: "/login",
  },
  {
    name: "Member Portal",
    description: "Secure dashboard access for members",
    className: "member",
    icon: UsersRound,
    href: "/member/login",
  },
];

function LoginPortal() {
  useEffect(() => {
    document.title = "University Portal | Saveetha Amaravati University";
  }, []);

  return (
    <main className="portal-page">
      <header className="portal-heading">
        <h1>University Portal</h1>
        <p>Select your role to access the management system</p>
      </header>

      <nav className="portal-grid" aria-label="Choose a portal">
        {portals.map(({ name, description, className, icon: Icon, href }) => (
          <a className={`portal-card portal-card-${className}`} href={href} key={name}>
            <span className="portal-card-icon" aria-hidden="true">
              <Icon size={28} strokeWidth={2.5} />
            </span>
            <h2>{name}</h2>
            <p>{description}</p>
            <span className="portal-card-action">
              Login Now <ArrowRight size={16} strokeWidth={2.5} />
            </span>
          </a>
        ))}
      </nav>
    </main>
  );
}

export default LoginPortal;
