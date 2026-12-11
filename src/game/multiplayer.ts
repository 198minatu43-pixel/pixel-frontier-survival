import type {
  AnimalEntity,
  ChatMessage,
  DefenseStructure,
  MonsterEntity,
  RemotePlayer,
  TilePlot,
  WorldResource,
} from './types';

export interface InitWorldPayload {
  playerId: string;
  roomCode: string;
  world: {
    day: number;
    timeOfDay: number;
    isNight: boolean;
    dailyHotItem: string;
    plots: Record<string, TilePlot>;
    resources: WorldResource[];
    animals: AnimalEntity[];
    defenses: DefenseStructure[];
    monsters: MonsterEntity[];
  };
  players: RemotePlayer[];
  chat: ChatMessage[];
}

export interface WorldTickPayload {
  day: number;
  timeOfDay: number;
  isNight: boolean;
  dailyHotItem: string;
  monsters: MonsterEntity[];
  animals: { id: string; hunger: number; produceProgress: number; hasProduce: boolean }[];
  plots: { key: string; growth: number; watered: boolean }[];
}

export interface MultiplayerHandlers {
  onInit: (data: InitWorldPayload) => void;
  onPlayerJoined: (player: RemotePlayer, chat?: ChatMessage) => void;
  onPlayerMoved: (player: RemotePlayer) => void;
  onPlayerLeft: (playerId: string, chat?: ChatMessage) => void;
  onWorldAction: (actionType: string, payload: Record<string, unknown>) => void;
  onWorldTick: (tick: WorldTickPayload) => void;
  onChatMessage: (message: ChatMessage) => void;
  onStatusChange: (status: 'disconnected' | 'connecting' | 'connected') => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private handlers: MultiplayerHandlers;
  private roomCode = '';
  private playerName = '';
  private isPublic = true;
  private closedByUser = false;
  private reconnectTimer: number | null = null;
  private queue: string[] = [];

  constructor(handlers: MultiplayerHandlers) {
    this.handlers = handlers;
  }

  public connect(roomCode: string, playerName: string, isPublic = true) {
    this.disconnect();
    this.closedByUser = false;
    this.roomCode = roomCode;
    this.playerName = playerName;
    this.isPublic = isPublic;
    this.openSocket();
  }

  private openSocket() {
    this.handlers.onStatusChange('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.handlers.onStatusChange('connected');
      ws.send(
        JSON.stringify({
          type: 'join',
          roomCode: this.roomCode,
          playerName: this.playerName,
          isPublic: this.isPublic,
        })
      );
      while (this.queue.length > 0) {
        const msg = this.queue.shift();
        if (msg) ws.send(msg);
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data));
        if (msg.type === 'init') {
          this.roomCode = msg.roomCode;
          this.handlers.onInit(msg as InitWorldPayload);
        } else if (msg.type === 'player:joined') {
          this.handlers.onPlayerJoined(msg.player, msg.chat);
        } else if (msg.type === 'player:moved') {
          this.handlers.onPlayerMoved(msg.player);
        } else if (msg.type === 'player:left') {
          this.handlers.onPlayerLeft(msg.playerId, msg.chat);
        } else if (msg.type === 'world:action') {
          this.handlers.onWorldAction(msg.actionType, msg.payload);
        } else if (msg.type === 'world:tick') {
          this.handlers.onWorldTick(msg as WorldTickPayload);
        } else if (msg.type === 'chat:message') {
          this.handlers.onChatMessage(msg.message);
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onclose = () => {
      this.handlers.onStatusChange('disconnected');
      if (!this.closedByUser) {
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2000);
      }
    };
  }

  public sendMove(payload: {
    x: number;
    y: number;
    dir: string;
    isMoving: boolean;
    actionTool: string | null;
    actionTimer: number;
    swordTier: number;
    buffTimer: number;
  }) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:move', ...payload }));
    }
  }

  public sendWorldAction(actionType: string, payload: Record<string, unknown>) {
    const raw = JSON.stringify({ type: 'world:action', actionType, payload });
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(raw);
    } else {
      this.queue.push(raw);
    }
  }

  public sendChat(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'chat:send', text }));
    }
  }

  public disconnect() {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.queue = [];
    this.handlers.onStatusChange('disconnected');
  }
}
