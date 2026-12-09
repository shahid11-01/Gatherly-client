// Static image imports resolve to a Metro asset id.
declare module "*.png" {
    const value: number;
    export default value;
}

declare module "*.jpg" {
    const value: number;
    export default value;
}
