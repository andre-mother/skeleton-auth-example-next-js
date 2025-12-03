import { NextResponse } from 'next/server';
import { getSessionWithRefresh } from '@/lib/session';
import { getUserInfo } from '@/lib/oauth';

export async function GET() {
  const session = await getSessionWithRefresh();

  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    // Get fresh user info from Skeleton
    const userInfo = await getUserInfo(session.accessToken);

    return NextResponse.json(userInfo);
  } catch (error) {
    console.error('Error getting user info:', error);
    return NextResponse.json(
      { error: 'Failed to get user info' },
      { status: 500 }
    );
  }
}
