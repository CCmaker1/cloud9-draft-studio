# Engine API

Import from ./engine in src/App.tsx. Generated with TypeScript from the source. Entry point exports only the named tempo members listed in index.d.ts.

## index.d.ts

~~~ts
import type { Action, Analysis, Champion, Draft, Match, Recommendation, Role } from './types';
export * from './types';
export * from './pool';
export * from './grid';
export declare const order: Omit<Action, 'id'>[];
export declare function next(d: Draft): Omit<Action, 'id'> | null;
export declare function assign(team: Champion[], used?: Role[]): Role[] | null;
export declare function legal(d: Draft, id: string): boolean;
export declare function play(d: Draft, id: string): Draft;
export declare function advance(d: Draft): Draft;
export declare const synergies: string[][];
export declare const counters: string[][];
export declare function balance(team: Champion[]): number;
export declare function analyze(d: Draft): Analysis;
export declare function recommend(d: Draft, limit?: number): Recommendation[];
export { objectives, routes, objectiveNames, summarizeTempo } from './tempo';
export * from './series';
export * from './scouting';
export declare const samples: Match[];
~~~

## types.d.ts

~~~ts
export type Side = 'blue' | 'red';
export type Role = 'TOP' | 'JGL' | 'MID' | 'ADC' | 'SUP';
export type Action = {
    side: Side;
    type: 'pick' | 'ban';
    id: string;
};
export type Damage = 'AD' | 'AP' | 'Mixed';
export type Champion = {
    id: string;
    name: string;
    damage: Damage;
    roles: Role[];
    stats: number[];
    tags: string[];
};
export type Draft = {
    actions: Action[];
    fearless: string[];
};
export type Recommendation = {
    champion: Champion;
    score: number;
    reasons: string[];
};
export type Analysis = {
    blue: number[];
    red: number[];
    edge: number;
    curve: number[];
    insights: string[];
};
export type Match = {
    name: string;
    actions: Action[];
    blue: string;
    red: string;
    winner?: Side;
    macro?: Macro;
    warnings: string[];
};
export type Objective = 'grubs' | 'herald' | 'dragon' | 'baron' | 'firstTower';
export type Route = 'top' | 'bot' | 'invade';
export type Macro = {
    control?: Partial<Record<Objective, Record<Side, number>>>;
    routes?: Partial<Record<Side, Route>>;
};
export type Ratio = {
    count: number;
    total: number;
    rate: number | null;
};
export type Tempo = {
    control: Record<Objective, Ratio>;
    routes: Record<Route, Ratio>;
};
~~~

## series.d.ts

~~~ts
import type { Draft, Action } from './types';
export type Series = {
    bestOf: 3 | 5;
    current: number;
    games: Action[][];
    future: Action[][];
};
export declare function createSeries(bestOf?: 3 | 5): Series;
export declare function currentDraft(s: Series): Draft;
export declare function switchGame(s: Series, index: number): Series;
export declare function draftChampion(s: Series, id: string): Series;
export declare function undo(s: Series): Series;
export declare function redo(s: Series): Series;
export declare const resetGame: (s: Series) => Series;
export declare const resetSeries: (s: Series) => Series;
~~~

## pool.d.ts

~~~ts
import type { Champion, Role } from './types';
export declare const roles: Role[];
export declare const axes: string[];
export declare const keyOf: (name: string) => string;
export declare const champions: Champion[];
export declare const pool: Map<string, Champion>;
~~~

## scouting.d.ts

~~~ts
import type { Match } from './types';
export declare function scout(matches: Match[], team: string): {
    team: string;
    tempo: import("./types").Tempo;
    games: number;
    blue: {
        wins: number;
        games: number;
        rate: number | null;
    };
    red: {
        wins: number;
        games: number;
        rate: number | null;
    };
    openings: {
        id: string;
        count: number;
    }[];
    byRole: {
        role: import("./types").Role;
        depth: number;
        pool: {
            id: string;
            count: number;
        }[];
    }[];
};
export declare const profiles: {
    team: string;
    tempo: import("./types").Tempo;
    players: string[];
    blue: {
        wins: number;
        games: number;
    };
    red: {
        wins: number;
        games: number;
    };
    firstPick: string;
    plan: string;
    pools: string[];
    label: string;
    roster: {
        role: import("./types").Role;
        player: string;
        pool: string[];
        depth: number;
    }[];
}[];
~~~

## grid.d.ts

~~~ts
import type { Match } from './types';
export declare function parseGrid(text: string): Match[];
export declare function parseGridFile(file: File): Promise<Match[]>;
~~~

## tempo.d.ts

~~~ts
import type { Macro, Objective, Route, Side, Tempo } from './types';
export declare const objectives: Objective[];
export declare const routes: Route[];
export declare const objectiveNames: Record<Objective, string>;
export declare function summarizeTempo(rows: {
    macro?: Macro;
    side: Side;
}[]): Tempo;
export declare function syntheticTempo(counts: number[], paths: number[]): Tempo;
type Row = Record<string, any>;
export declare function readMacro(game: Row, teams: Partial<Record<Side, Row>>, warnings: string[]): Macro | undefined;
export {};
~~~
