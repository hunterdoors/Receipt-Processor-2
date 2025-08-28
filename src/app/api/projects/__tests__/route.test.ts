// Mock the NextResponse
const mockJson = jest.fn();
const mockStatus = jest.fn().mockReturnThis();

// Mock the route handlers
jest.mock('next/server', () => ({
  NextResponse: {
    json: (data: any) => ({
      json: () => Promise.resolve(data),
      status: mockStatus,
    }),
  },
}));

// Import after mocks
import { POST, GET } from '../route';
import { supabaseAdmin } from '@/lib/supabase';

// Create a proper Request mock
class MockRequest {
  private body: any;
  method: string = 'POST';
  url: string = 'http://localhost/api/projects';
  headers: Headers = new Headers({ 'Content-Type': 'application/json' });
  cache: RequestCache = 'default';
  credentials: RequestCredentials = 'same-origin';
  destination: RequestDestination = '';
  integrity: string = '';
  keepalive: boolean = false;
  mode: RequestMode = 'cors';
  redirect: RequestRedirect = 'follow';
  referrer: string = '';
  referrerPolicy: ReferrerPolicy = 'no-referrer';
  signal: AbortSignal = new AbortController().signal;
  bodyUsed: boolean = false;
  readonly [Symbol.toStringTag]: 'Request' = 'Request';
  
  constructor(body: any) {
    this.body = body;
  }
  
  async json() {
    return this.body;
  }
  
  async arrayBuffer(): Promise<ArrayBuffer> {
    return new ArrayBuffer(0);
  }
  
  async blob(): Promise<Blob> {
    return new Blob();
  }
  
  async formData(): Promise<FormData> {
    return new FormData();
  }
  
  async text(): Promise<string> {
    return JSON.stringify(this.body);
  }
  
  clone(): Request {
    return this as unknown as Request;
  }
}

// Mock the request object
const createMockRequest = (body: any) => new MockRequest(body) as unknown as Request;

// Mock Supabase client
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockInsert = jest.fn();
const mockUpdate = jest.fn();
const mockDelete = jest.fn();
const mockEq = jest.fn();
const mockOrder = jest.fn();
const mockSingle = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabaseAdmin: {
    from: mockFrom.mockReturnThis(),
    select: mockSelect.mockReturnThis(),
    insert: mockInsert.mockReturnThis(),
    update: mockUpdate.mockReturnThis(),
    delete: mockDelete.mockReturnThis(),
    eq: mockEq.mockReturnThis(),
    order: mockOrder.mockReturnThis(),
    single: mockSingle.mockResolvedValue({ data: null, error: null }),
  },
}));

describe('Projects API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/projects', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return a list of projects', async () => {
      // Mock the response from Supabase
      const mockProjects = [
        { id: '1', name: 'Project 1', code: 'P1' },
        { id: '2', name: 'Project 2', code: 'P2' },
      ];
      
      mockFrom.mockReturnValueOnce({
        select: mockSelect.mockReturnValueOnce({
          order: mockOrder.mockResolvedValueOnce({
            data: mockProjects,
            error: null,
          }),
        }),
      });

      const response = await GET();
      const data = await response.json();

      expect(mockFrom).toHaveBeenCalledWith('projects');
      expect(mockSelect).toHaveBeenCalledWith('*');
      expect(mockOrder).toHaveBeenCalledWith('name', { ascending: true });
      
      // The actual response is the mock data we set up
      expect(data).toEqual(mockProjects);
    });

    it('should handle errors', async () => {
      // Mock an error from Supabase
      mockFrom.mockReturnValueOnce({
        select: mockSelect.mockReturnValueOnce({
          order: mockOrder.mockRejectedValueOnce(new Error('Database error')),
        }),
      });

      const response = await GET();
      const data = await response.json();

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(data.error).toBe('Failed to fetch projects');
    });
  });

  describe('POST /api/projects', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should create a new project', async () => {
      const projectData = {
        name: 'New Project',
        code: 'NP1',
      };

      // Mock the response from Supabase
      mockFrom.mockReturnValueOnce({
        insert: mockInsert.mockResolvedValueOnce({
          data: { id: 'new-project-id', ...projectData },
          error: null,
        }),
      });

      const req = createMockRequest(projectData);
      const response = await POST(req as unknown as Request);
      const data = await response.json();

      expect(mockFrom).toHaveBeenCalledWith('projects');
      expect(mockInsert).toHaveBeenCalledWith([projectData]);
      expect(data).toEqual({ id: 'new-project-id', ...projectData });
    });

    it('should return 400 if required fields are missing', async () => {
      const req = createMockRequest({ name: 'Incomplete' });
      const response = await POST(req as unknown as Request);
      const data = await response.json();

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Name and code are required' });
      expect(data).toEqual({ error: 'Name and code are required' });
    });

    it('should handle duplicate project codes', async () => {
      const projectData = {
        name: 'Duplicate Project',
        code: 'DP1',
      };

      // Mock a duplicate key error
      mockFrom.mockReturnValueOnce({
        insert: mockInsert.mockResolvedValueOnce({
          data: null,
          error: { code: '23505' },
        }),
      });

      const req = createMockRequest(projectData);
      const response = await POST(req as unknown as Request);
      const data = await response.json();

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Project code already exists' });
      expect(data).toEqual({ error: 'Project code already exists' });
    });
  });
});
