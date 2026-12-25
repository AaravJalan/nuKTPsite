import type { ReactNode } from "react";
import ArcadeSky from "./ArcadeSky";
import LandingSection from "./LandingSection";
import PixelWorld from "./PixelWorld";

const faqs: { question: string; answer: ReactNode }[] = [
  {
    question: "What if I have no previous tech experience?",
    answer:
      "No prior tech experience is needed to join KTP. We seek potential in problem-solving, communication, and analytical skills, as well as a genuine passion for tech. If these qualities resonate with you, you'll fit right in.",
  },
  {
    question: "What does the time commitment look like?",
    answer:
      "Pledging for KTP typically requires a 2-5 hour per week commitment. After initiation, this time commitment decreases, but how much you get out of KTP depends on what you put into it, as is the case with all campus organizations.",
  },
  {
    question: "Which majors are represented in KTP?",
    answer:
      "Kappa Theta Pi's members come from many tech-related majors, including Computer Science, Economics, MatSci, Industrial Engienering, Biomedical Engineering, Computer Engineering, and more. We welcome all who are passionate about tech, regardless of major.",
  },
  {
    question: "How often do you recruit?",
    answer: "We typically hold two recruitment cycles each year: one in winter and one in spring.",
  },
  {
    question: "How do I apply, and what does the process look like?",
    answer: (
      <>
        Apply through our rush portal at{" "}
        <a href="https://rush.ktpnu.com" target="_blank" rel="noreferrer" className="font-semibold">
          rush.ktpnu.com
        </a>
        . Our rush process includes a variety of group and individual events designed to help us get to know you better. Some events focus on your technical abilities, while others look at your social skills and how well you work with others.
      </>
    ),
  },
  {
    question: "Do I have to attend every rush event?",
    answer: (
      <>
        Yes. If you have extenuating circumstances, reach out to{" "}
        <a href="mailto:ktpnorthwestern@gmail.com" className="font-semibold">
          ktpnorthwestern@gmail.com
        </a>
        .
      </>
    ),
  },
  {
    question: "Who can rush?",
    answer:
      "Our rush class is mostly freshmen and sophomores, with limited space for upperclassmen. Don't let this discourage you, though. If you're interested, apply!",
  },
  {
    question: "Are there any requirements (GPA, internships, etc.) to apply?",
    answer:
      "No, though we do consider these in your application. We assess not just where you are now, but your potential for growth and development.",
  },
  {
    question: "If I don't get a bid, can I rush again?",
    answer:
      "Yes! Many of our members rushed more than once, and we don't see that as a bad thing.",
  },
  {
    question: "What do I get as a member of KTP?",
    answer:
      "You get access to our current members and alumni, many of whom work or have worked at some of the most interesting and prestigious tech companies in the world. You can ask them about referrals, recruiting advice, mock interviews, or anything else. We also place a strong emphasis on technical development: honing your technical skills, exploring the niches you're interested in, working on fun and interesting projects, landing internships, and more.",
  },
];

function FAQElement(faq: { question: string; answer: ReactNode }) {
  return (
    <div key={faq.question}>
      <dt className="text-lg font-medium leading-6 text-white">
        {faq.question}
      </dt>
      <dd className="mt-2 text-base text-indigo-200">{faq.answer}</dd>
    </div>
  );
}

function FAQs() {
  return (
    <LandingSection
      id="faq"
      className="studio-faq studio-section arcade-sky-section"
      scenery={
        <>
          <ArcadeSky phase={3} />
          <PixelWorld scene="cavern" />
        </>
      }
    >
      <div className="bg-indigo-800">
        <div className="mx-auto max-w-7xl py-16 px-4 sm:py-20 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Frequently asked questions
          </h2>
          <p className="pt-1 leading-6 text-indigo-200">
            For further information, email us at{" "}
            <a href="mailto:ktpnorthwestern@gmail.com" className="font-semibold">
              ktpnorthwestern@gmail.com
            </a>
          </p>
          <div className="mt-6 border-t border-indigo-300/25 pt-10">
            <dl className="space-y-10 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-12 md:space-y-0">
              {faqs.map((faq) => FAQElement(faq))}
            </dl>
          </div>
        </div>
      </div>
    </LandingSection>
  );
}

export default FAQs;
