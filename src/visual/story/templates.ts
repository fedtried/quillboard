// Lane templates and the shared colour palette for the story board.
export const LANE_COLORS = ['#6366f1', '#0ea5e9', '#0d9488', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#9333ea', '#64748b'];

export interface LaneTemplate {
  id: string;
  name: string;
  blurb: string;
  lanes: string[];
}

export const LANE_TEMPLATES: LaneTemplate[] = [
  { id: 'three-acts', name: 'Three acts', blurb: 'The classic beginning, middle and end.', lanes: ['Act 1', 'Act 2', 'Act 3'] },
  { id: 'heist', name: 'Heist stages', blurb: 'From the pitch to the getaway.', lanes: ['Setup', 'The plan', 'Recon gone wrong', 'The job before the job', 'Execution', 'Aftermath'] },
  { id: 'hero', name: "Hero's Journey", blurb: 'Six broad stages of the adventure.', lanes: ['Ordinary world', 'Call and threshold', 'Tests and allies', 'The ordeal', 'The road back', 'Return'] },
  { id: 'cat', name: 'Save the Cat', blurb: 'Four blocks with a split middle.', lanes: ['Act 1', 'Act 2A', 'Act 2B', 'Act 3'] },
  { id: 'blank', name: 'Blank board', blurb: 'One empty lane. Add the rest yourself.', lanes: ['Lane 1'] },
];
