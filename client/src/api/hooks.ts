import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

export const useTopics = (kind?: string) => {
  return useQuery({
    queryKey: ['topics', kind],
    queryFn: () => api.getTopics(kind),
  });
};

export const useTopic = (id: string | null) => {
  return useQuery({
    queryKey: ['topic', id],
    queryFn: () => api.getTopic(id!),
    enabled: !!id,
  });
};

export const useRefreshTopics = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.refreshTopics,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics'] });
    },
  });
};

export const useGenerateQuizzes = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ topicId, options }: { topicId: string; options?: any }) =>
      api.generateQuizzes(topicId, options),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['topic', variables.topicId] });
    },
  });
};

export const useJob = (jobId: string | null, refetchInterval?: number) => {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: () => api.getJob(jobId!),
    enabled: !!jobId,
    refetchInterval: (data) => {
      // Poll every second while running
      if (data?.status === 'running') return refetchInterval || 1000;
      return false;
    },
  });
};

export const useRetryJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.retryJob,
    onSuccess: (_, jobId) => {
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
    },
  });
};
