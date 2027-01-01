const paths = {
  "book": "M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21",
  "folder": "M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18ZM2 10H22",
  "sun": "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  "pen": "M4 16L17 3Q19 1 21 4L22 6 8 20 3 21ZM15 5L19 9M13 21H22",
  "leaf": "M5 18C-2 5 14 7 21 2Q23 23 5 18ZM2 22L15 10",
  "sprout": "M12 22Q14 10 2 6Q2 15 11 14M12 18Q12 10 17 7M13 12Q11 3 22 2Q22 12 13 12",
  "bookmark": "M5 21V4Q5 2 7 2H17Q19 2 19 4V21L12 16Z",
  "help": "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2L12 13V14M12 17v.3",
  "user": "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0"
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}
