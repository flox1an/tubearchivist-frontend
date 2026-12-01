import { Heart, ThumbsUp, ChevronDown, ChevronUp } from 'lucide-react';
import formatDate from '../functions/formatDates';
import { useState } from 'react';
import Linkify from './Linkify';
import formatNumbers from '../functions/formatNumbers';

export type CommentsType = {
  comment_id: string;
  comment_text: string;
  comment_timestamp: number;
  comment_time_text: string;
  comment_likecount: number;
  comment_is_favorited: boolean;
  comment_author: string;
  comment_author_id: string;
  comment_author_thumbnail: string;
  comment_author_is_uploader: boolean;
  comment_parent: string;
  comment_replies: CommentsType[];
};

type CommentBoxProps = {
  comment: CommentsType;
  showThread?: boolean;
  onTimestampClick?: (seconds: number) => void;
};

const CommentBox = ({ comment, showThread = false, onTimestampClick }: CommentBoxProps) => {
  const [showSubComments, setShowSubComments] = useState(showThread);
  const hasSubComments = comment.comment_replies?.length > 0;
  return (
    <article className="watch-comment">
      <div className="watch-comment-avatar" aria-hidden="true">
        {comment.comment_author?.charAt(0).toUpperCase() || '?'}
      </div>
      <div className="watch-comment-body">
        <div className="watch-comment-heading">
          <strong>
            {comment.comment_author}
            {comment.comment_author_is_uploader && ' · Creator'}
          </strong>
          <time>{formatDate(comment.comment_timestamp * 1000)}</time>
        </div>
        <p>
          <Linkify onTimestampClick={onTimestampClick}>{comment.comment_text}</Linkify>
        </p>
        <div className="watch-comment-meta">
          {comment.comment_likecount > 0 && (
            <span>
              <ThumbsUp size={15} />{' '}
              {formatNumbers(comment.comment_likecount, { notation: 'compact' })}
            </span>
          )}
          {comment.comment_is_favorited && (
            <span title="Creator heart">
              <Heart size={15} /> Creator heart
            </span>
          )}
        </div>
        {hasSubComments && (
          <>
            <button
              className="watch-replies-toggle"
              aria-expanded={showSubComments}
              onClick={() => setShowSubComments(!showSubComments)}
            >
              {showSubComments ? <ChevronUp size={16} /> : <ChevronDown size={16} />}{' '}
              {comment.comment_replies.length} replies
            </button>
            {showSubComments && (
              <div className="watch-replies">
                {comment.comment_replies.map(reply => (
                  <CommentBox
                    key={reply.comment_id}
                    comment={reply}
                    onTimestampClick={onTimestampClick}
                    showThread={showSubComments}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
};

export default CommentBox;
