export interface CareerSource {
  id: string;
  companyName: string;
  careersUrl: string;
  ats?: "greenhouse" | "lever" | "custom";
  boardToken?: string;
}

export const INITIAL_CAREER_SOURCES: CareerSource[] = [
  {
    id: "ness",
    companyName: "Ness Technologies (נס טכנולוגיות)",
    careersUrl: "https://www.ness-tech.co.il/careers/",
    ats: "custom",
  },
  {
  id: "rafael",
  companyName: "Rafael (רפאל)",
  careersUrl: "https://www.rafael.co.il/careers/",
  ats: "custom",
},
];
