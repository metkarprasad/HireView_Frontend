
import {
  Sparkles,
  Users,
  FileText,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Target,
  Video,
  Brain,
} from "lucide-react";
import {useNavigate} from "react-router-dom";
  
const Main = () => {
  const interviews = [
    {
      id: 1,
      name: "AI Interview",
      subtitle: "Practice with artificial intelligence",
      category: "AI POWERED",
      icon: Brain,
      img: "https://images.openai.com/static-rsc-4/c85WK34CVUBEIktwgs2TBnOKcSmQNL6tczI293EYtslJJoCosnHd2VS6GNkxt2G4P5R8aUSuRrIEaigOy8WbBHVDnia1QUR0-CVEcRt7tYWf4kEUuSwJrgmzLKCVHw8KD7G00ib23ZaZYLcNjwGB59aPmJ64IAzULa67DXxqvUq7l-2L4M1njdPbnDhTbSmo?purpose=fullsize",
      desc: "Practice real-world interview questions with an AI-powered interviewer. Get intelligent feedback on your answers, communication skills, and technical knowledge to improve your confidence and interview performance.",
      features: ["Instant AI feedback", "Real-time questions", "Performance insights"],
      color: "indigo",
      link:"ai-interview"
    },
    {
      id: 2,
      name: "One-on-One Interview",
      subtitle: "Connect and practice with real people",
      category: "LIVE INTERVIEW",
      icon: Users,
      img: "https://images.openai.com/static-rsc-4/DyeoDw5K08j_wVv4G5evay5lrcakwx2fPbdD2JR-ToZCTb_1UUwrej1U9k44FYck9wMMIxB7gvvHAWUeYHjj96z9w_Gd9FSgwQ11pXVtwAx9qfn98neAFChS2p4Ci6m9GM5xvs5pR5_3_RvP65CcRQhordQLMdeI2jPDkbXd2qzLyNqPK7_OHvh-NM-DuksZ?purpose=fullsize",
      desc: "Experience live interviews with another person in a real-time environment. Connect with interviewers or fellow candidates, exchange questions, and develop your communication and interpersonal skills.",
      features: ["Live video interaction", "Real interview experience", "Communication practice"],
      color: "blue",
      link:"live-interview"
    },
    {
      id: 3,
      name: "Resume Based Interview",
      subtitle: "Prepare using your professional profile",
      category: "PERSONALIZED",
      icon: FileText,
      img: "https://images.openai.com/static-rsc-4/zNrLwzHG98Il1oRxN5KDKZnX2YwlaolGDw1DzGAFhvCzgjtXfxIAUFJTdHU6GCc3uFW1WRD9vW3pAzr7x4aKJYGG3-JucQHDrINoQhoxdeXDi3IVhnHV34MaQwSFbhBDUdOX9E5KEpGj7r7aQxMuGAPGtRYSWTUMVqtmcn1_xz4oi-TEvo2G-lJuFaxsuSe2?purpose=fullsize",
      desc: "Upload your resume and let AI analyze your skills, experience, and projects. Receive personalized interview questions based on your professional background and prepare to explain your achievements confidently.",
      features: ["Resume analysis", "Personalized questions", "Skill-based preparation"],
      color: "violet",
      link:"resume-based-interview"
    },
  ];


  const benefits = [
    {
      icon: ShieldCheck,
      title: "Smart Preparation",
      desc: "Prepare confidently with structured interview experiences."
    },
    {
      icon: Zap,
      title: "AI-Powered Insights",
      desc: "Get intelligent feedback and identify improvement areas."
    },
    {
      icon: Target,
      title: "Career Focused",
      desc: "Build the skills and confidence needed for your next opportunity."
    }
  ];
  const navigate= useNavigate()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 px-5 py-20 sm:px-10 lg:px-16">

        {/* Background decoration */}
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-40 left-10 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">

          <div className="max-w-3xl">

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-indigo-100 backdrop-blur-sm">
              <Sparkles size={16} className="text-cyan-300" />
              Your smarter way to prepare for interviews
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Welcome to{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-indigo-300 bg-clip-text text-transparent">
                HireView.
              </span>
              <br />
              Your next opportunity starts here.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-indigo-100/80 sm:text-lg">
              A smarter recruitment and interview management platform
              designed to help candidates prepare, practice, and perform
              with confidence. Experience AI-powered interviews,
              real-time interactions, and personalized preparation.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">

              <div className="flex items-center gap-2 text-sm text-indigo-100">
                <Brain size={18} className="text-cyan-300" />
                AI-powered preparation
              </div>

              <div className="flex items-center gap-2 text-sm text-indigo-100">
                <Video size={18} className="text-cyan-300" />
                Real-time interviews
              </div>

            </div>
          </div>

          <div className="mt-14 flex flex-wrap gap-8 border-t border-white/15 pt-8">

            <div>
              <p className="text-2xl font-bold text-white">3</p>
              <p className="mt-1 text-sm text-indigo-200">Interview experiences</p>
            </div>

            <div>
              <p className="text-2xl font-bold text-white">AI</p>
              <p className="mt-1 text-sm text-indigo-200">Intelligent preparation</p>
            </div>

            <div>
              <p className="text-2xl font-bold text-white">24/7</p>
              <p className="mt-1 text-sm text-indigo-200">Learn at your pace</p>
            </div>

          </div>
        </div>
      </section>

      {/* INTERVIEW SECTION */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-16">

        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-600">
              Explore opportunities
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Choose Your Interview Experience
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">
              Select the interview experience that matches your preparation
              goals and take the next step towards your career.
            </p>
          </div>

          <span className="text-sm font-medium text-slate-400">
            03 Experiences Available
          </span>

        </div>

        {/* INTERVIEW CARDS */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">

          {interviews.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-indigo-200 hover:shadow-xl"
              >

                {/* Image */}
                <div className="relative h-52 overflow-hidden bg-slate-100">

                  <img
                    src={item.img}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 to-transparent" />

                  <span className="absolute left-4 top-4 rounded-full border border-white/30 bg-white/90 px-3 py-1.5 text-xs font-bold tracking-wide text-indigo-700 backdrop-blur">
                    {item.category}
                  </span>

                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col p-6">

                  <div className="mb-4 flex items-center gap-3">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon size={23} />
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>

                  </div>

                  <p className="text-sm leading-7 text-slate-500">
                    {item.desc}
                  </p>

                  {/* Features */}
                  <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">

                    {item.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2.5 text-sm text-slate-600">

                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                          ✓
                        </span>

                        {feature}

                      </div>
                    ))}

                  </div>

                  <div className="mt-auto pt-7">

                    <div className="flex cursor-pointer items-center justify-between border-t border-slate-100 pt-5 text-sm font-semibold text-indigo-600 transition-colors group-hover:text-indigo-800"
                    onClick={() => { navigate(`/${item.link}`)}}>
                      <span>Explore experience</span>
                      <ArrowUpRight size={19} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                    </div>

                  </div>

                </div>

              </div>
            );
          })}

        </div>
      </section>

      {/* ABOUT HIREVIEW */}
      <section className="border-y border-slate-200 bg-white px-5 py-16 sm:px-10 lg:px-16">

        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">

          <div>

            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-indigo-600">
              About HireView
            </p>

            <h2 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
              Transforming the way people prepare and recruit.
            </h2>

            <p className="mt-6 text-base leading-8 text-slate-500">
              HireView is an intelligent recruitment and interview management
              platform designed to simplify the hiring process and bridge the
              gap between talent and opportunity. It provides a centralized
              environment for managing candidate profiles, job applications,
              interview scheduling, assessments, and recruitment activities.
              With AI-powered evaluations, online interviews, and performance
              insights, HireView helps candidates improve their interview
              skills and enables recruiters to make smarter, more informed
              hiring decisions.
            </p>

          </div>

          {/* BENEFITS */}
          <div className="space-y-5">

            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <div
                  key={index}
                  className="flex gap-5 rounded-2xl border border-slate-100 bg-slate-50 p-5 transition-all hover:border-indigo-100 hover:bg-indigo-50/40"
                >

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                    <Icon size={23} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      {benefit.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {benefit.desc}
                    </p>
                  </div>

                </div>
              );
            })}

          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 px-5 py-8 text-center">

        <div className="flex items-center justify-center gap-2 text-lg font-bold text-white">
          <Sparkles size={20} className="text-indigo-400" />
          HireView
        </div>

        <p className="mt-3 text-sm text-slate-400">
          Empowering talent. Simplifying recruitment. Building better careers.
        </p>

        <p className="mt-5 text-xs text-slate-600">
          © {new Date().getFullYear()} HireView. All rights reserved.
        </p>

      </footer>

    </div>
  );
};

export default Main;
