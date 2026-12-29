/** The camera frame, and for a moment the picture just taken. */
export function Viewfinder(props: { shot: { image: string; comment: string; n: number } | null; drag: boolean }) {
  return (
    <div class="viewfinder">
      <div class="frame"><i /><i /><i /><i /></div>
      <div class="label plain keys">{props.drag ? 'Drag to aim, Space to shoot, F to put the camera away' : 'Click to shoot, F to put the camera away'}</div>
      {props.shot && <div class="flash" key={`f${props.shot.n}`} />}
      {props.shot && (
        <figure class="print" key={props.shot.n}>
          <img src={props.shot.image} alt="The picture you just took" width="480" height="360" />
          <figcaption>{props.shot.comment}</figcaption>
        </figure>
      )}
    </div>
  )
}
