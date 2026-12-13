import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface SampleQuery {
  label: string;
  question: string;
  answer: string;
  timestamp: string;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  activeTab: 'learner' | 'trainer' = 'learner';

  heroInput = '';

  ragQuestion = 'How does Raft elect a leader without split votes?';
  ragAnswer =
    'Elena explains that Raft uses randomized election timeouts between 150ms and 300ms so one candidate requests votes before peers time out.';
  ragTimestamp = 'Cited at 14:22';

  readonly sampleQueries: SampleQuery[] = [
    {
      label: 'Raft leader election',
      question: 'How does Raft elect a leader?',
      answer:
        'Elena explains that Raft uses randomized election timeouts between 150ms and 300ms so one candidate requests votes before peers time out.',
      timestamp: 'Cited at 14:22',
    },
    {
      label: 'Figma tokens to CSS',
      question: 'How do Figma variables map to CSS tokens?',
      answer:
        'Marcus walks through exporting semantic collection modes directly into tailwind.config.js keys so light and dark surfaces stay synced.',
      timestamp: 'Cited at 08:45',
    },
    {
      label: 'SQL window functions',
      question: 'When to use SQL window functions?',
      answer:
        'Priya demonstrates using OVER (PARTITION BY cohort_month) when you need running totals without collapsing individual user rows.',
      timestamp: 'Cited at 21:10',
    },
  ];

  selectTab(tab: 'learner' | 'trainer'): void {
    this.activeTab = tab;
  }

  applySampleQuery(sample: SampleQuery): void {
    this.heroInput = sample.question;
    this.ragQuestion = sample.question;
    this.ragAnswer = sample.answer;
    this.ragTimestamp = sample.timestamp;
    this.activeTab = 'learner';
  }

  onHeroSubmit(): void {
    const q = this.heroInput.trim();
    if (!q) return;

    const match = this.sampleQueries.find((s) => s.question === q);
    this.activeTab = 'learner';
    this.ragQuestion = q;
    this.ragAnswer = match
      ? match.answer
      : `Matched 3 lecture segments mentioning "${q}" across Distributed Systems in Go and Applied SQL.`;
    this.ragTimestamp = match ? match.timestamp : 'Cited at 11:04';
  }
}
