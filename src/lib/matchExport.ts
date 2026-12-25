import { saveFile } from '@/lib/native';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Match, Team, BatsmanStats, BowlerStats } from '@/types/cricket';

interface InningsData {
  totalRuns: number;
  wickets: number;
  overs: number;
  balls: number;
  fours: number;
  sixes: number;
  extras: number;
}

interface ExportData {
  match: Match;
  teamA: Team;
  teamB: Team;
  batting1Team: Team;
  batting2Team: Team;
  innings1: InningsData;
  innings2: InningsData;
  batsmen1: BatsmanStats[];
  batsmen2: BatsmanStats[];
  bowlers1: BowlerStats[];
  bowlers2: BowlerStats[];
  winner: Team | null;
}

// jspdf-autotable records where the last table ended on the document itself.
const lastTableY = (doc: unknown) =>
  (doc as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

export async function exportToExcel(data: ExportData) {
  const workbook = XLSX.utils.book_new();

  // Match Summary Sheet
  const summaryData = [
    ['MATCH SUMMARY'],
    [],
    ['Match', `${data.teamA.name} vs ${data.teamB.name}`],
    ['Venue', data.match.venue || 'N/A'],
    ['Overs', data.match.total_overs],
    ['Result', data.winner ? `${data.winner.name} Won` : data.match.result === 'tied' ? 'Match Tied' : 'N/A'],
    [],
    ['1ST INNINGS', data.batting1Team.name],
    ['Score', `${data.innings1.totalRuns}/${data.innings1.wickets}`],
    ['Overs', `${data.innings1.overs}.${data.innings1.balls}`],
    ['Fours', data.innings1.fours],
    ['Sixes', data.innings1.sixes],
    ['Extras', data.innings1.extras],
    [],
    ['2ND INNINGS', data.batting2Team.name],
    ['Score', `${data.innings2.totalRuns}/${data.innings2.wickets}`],
    ['Overs', `${data.innings2.overs}.${data.innings2.balls}`],
    ['Fours', data.innings2.fours],
    ['Sixes', data.innings2.sixes],
    ['Extras', data.innings2.extras],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

  // 1st Innings Batting
  const batting1Data = [
    [`${data.batting1Team.name} - BATTING`],
    ['Player', 'Runs', 'Balls', '4s', '6s', 'SR', 'Out'],
    ...data.batsmen1.map(b => [
      b.player_name,
      b.runs,
      b.balls_faced,
      b.fours,
      b.sixes,
      b.strike_rate.toFixed(1),
      b.is_out ? 'Yes' : 'Not Out'
    ])
  ];
  const batting1Sheet = XLSX.utils.aoa_to_sheet(batting1Data);
  XLSX.utils.book_append_sheet(workbook, batting1Sheet, '1st Inn Batting');

  // 1st Innings Bowling
  const bowling1Data = [
    [`${data.batting2Team.name} - BOWLING (1st Innings)`],
    ['Bowler', 'Overs', 'Runs', 'Wickets', 'Economy'],
    ...data.bowlers1.map(b => [
      b.player_name,
      `${b.overs}.${b.balls % 6}`,
      b.runs_conceded,
      b.wickets,
      b.economy.toFixed(2)
    ])
  ];
  const bowling1Sheet = XLSX.utils.aoa_to_sheet(bowling1Data);
  XLSX.utils.book_append_sheet(workbook, bowling1Sheet, '1st Inn Bowling');

  // 2nd Innings Batting
  const batting2Data = [
    [`${data.batting2Team.name} - BATTING`],
    ['Player', 'Runs', 'Balls', '4s', '6s', 'SR', 'Out'],
    ...data.batsmen2.map(b => [
      b.player_name,
      b.runs,
      b.balls_faced,
      b.fours,
      b.sixes,
      b.strike_rate.toFixed(1),
      b.is_out ? 'Yes' : 'Not Out'
    ])
  ];
  const batting2Sheet = XLSX.utils.aoa_to_sheet(batting2Data);
  XLSX.utils.book_append_sheet(workbook, batting2Sheet, '2nd Inn Batting');

  // 2nd Innings Bowling
  const bowling2Data = [
    [`${data.batting1Team.name} - BOWLING (2nd Innings)`],
    ['Bowler', 'Overs', 'Runs', 'Wickets', 'Economy'],
    ...data.bowlers2.map(b => [
      b.player_name,
      `${b.overs}.${b.balls % 6}`,
      b.runs_conceded,
      b.wickets,
      b.economy.toFixed(2)
    ])
  ];
  const bowling2Sheet = XLSX.utils.aoa_to_sheet(bowling2Data);
  XLSX.utils.book_append_sheet(workbook, bowling2Sheet, '2nd Inn Bowling');

  // Download
  const fileName = `${data.teamA.short_name}_vs_${data.teamB.short_name}_${new Date().toISOString().split('T')[0]}.xlsx`;
  await saveFile(fileName, XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' }), () =>
    XLSX.writeFile(workbook, fileName),
  );
}

export async function exportToPDF(data: ExportData) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Title
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('MATCH SCORECARD', pageWidth / 2, 20, { align: 'center' });

  // Match Info
  doc.setFontSize(14);
  doc.text(`${data.teamA.name} vs ${data.teamB.name}`, pageWidth / 2, 30, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const matchInfo = [
    data.match.venue ? `Venue: ${data.match.venue}` : null,
    `Overs: ${data.match.total_overs}`,
    data.match.match_date ? `Date: ${new Date(data.match.match_date).toLocaleDateString()}` : null,
  ].filter(Boolean).join(' | ');
  doc.text(matchInfo, pageWidth / 2, 38, { align: 'center' });

  // Result
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  const resultText = data.winner 
    ? `Result: ${data.winner.name} Won` 
    : data.match.result === 'tied' 
      ? 'Result: Match Tied' 
      : '';
  if (resultText) {
    doc.text(resultText, pageWidth / 2, 48, { align: 'center' });
  }

  let yPos = 58;

  // 1st Innings Summary
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`1st Innings: ${data.batting1Team.name}`, 14, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(`${data.innings1.totalRuns}/${data.innings1.wickets} (${data.innings1.overs}.${data.innings1.balls} overs)`, 14, yPos + 6);
  
  yPos += 14;

  // 1st Innings Batting Table
  autoTable(doc, {
    startY: yPos,
    head: [['Batsman', 'R', 'B', '4s', '6s', 'SR', 'Status']],
    body: data.batsmen1.map(b => [
      b.player_name,
      b.runs,
      b.balls_faced,
      b.fours,
      b.sixes,
      b.strike_rate.toFixed(1),
      b.is_out ? 'Out' : 'Not Out'
    ]),
    theme: 'striped',
    headStyles: { fillColor: [34, 139, 34] },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  yPos = lastTableY(doc) + 10;

  // 1st Innings Bowling Table
  doc.setFont('helvetica', 'bold');
  doc.text('Bowling', 14, yPos);
  yPos += 4;

  autoTable(doc, {
    startY: yPos,
    head: [['Bowler', 'O', 'R', 'W', 'Econ']],
    body: data.bowlers1.map(b => [
      b.player_name,
      `${b.overs}.${b.balls % 6}`,
      b.runs_conceded,
      b.wickets,
      b.economy.toFixed(2)
    ]),
    theme: 'striped',
    headStyles: { fillColor: [178, 34, 34] },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // Add new page if needed
  yPos = lastTableY(doc) + 15;
  if (yPos > 200) {
    doc.addPage();
    yPos = 20;
  }

  // 2nd Innings Summary
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`2nd Innings: ${data.batting2Team.name}`, 14, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(`${data.innings2.totalRuns}/${data.innings2.wickets} (${data.innings2.overs}.${data.innings2.balls} overs)`, 14, yPos + 6);
  
  yPos += 14;

  // 2nd Innings Batting Table
  autoTable(doc, {
    startY: yPos,
    head: [['Batsman', 'R', 'B', '4s', '6s', 'SR', 'Status']],
    body: data.batsmen2.map(b => [
      b.player_name,
      b.runs,
      b.balls_faced,
      b.fours,
      b.sixes,
      b.strike_rate.toFixed(1),
      b.is_out ? 'Out' : 'Not Out'
    ]),
    theme: 'striped',
    headStyles: { fillColor: [34, 139, 34] },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  yPos = lastTableY(doc) + 10;

  // 2nd Innings Bowling Table
  doc.setFont('helvetica', 'bold');
  doc.text('Bowling', 14, yPos);
  yPos += 4;

  autoTable(doc, {
    startY: yPos,
    head: [['Bowler', 'O', 'R', 'W', 'Econ']],
    body: data.bowlers2.map(b => [
      b.player_name,
      `${b.overs}.${b.balls % 6}`,
      b.runs_conceded,
      b.wickets,
      b.economy.toFixed(2)
    ]),
    theme: 'striped',
    headStyles: { fillColor: [178, 34, 34] },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // Footer
  const finalY = lastTableY(doc) + 15;
  doc.setFontSize(8);
  doc.setTextColor(128);
  doc.text(`Generated on ${new Date().toLocaleString()}`, pageWidth / 2, finalY, { align: 'center' });

  // Download
  const fileName = `${data.teamA.short_name}_vs_${data.teamB.short_name}_${new Date().toISOString().split('T')[0]}.pdf`;
  await saveFile(fileName, doc.output('datauristring').split(',')[1], () => doc.save(fileName));
}
